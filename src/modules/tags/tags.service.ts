import {
  forwardRef,
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Tag } from '@/schemas/tag.schema';
import { FilterQuery, Model } from 'mongoose';
import { CreateTagDto } from './dto/create-tag.dto';
import { plainToInstance } from 'class-transformer';
import { TagResDto } from './dto/tag-res.dto';
import { ValidationException } from '@/exceptions/validation.exception';
import { ErrorCode } from '@/constants/error-code.constant';
import { ListTagDto } from '@/modules/tags/dto/list-tag.dto';
import { OffsetPaginatedDto } from '@/common/dto/offset-pagination/paginated.dto';
import { paginate } from '@/utils/offset-pagination';
import { ensureObjectId } from '@/helpers/ensureObjectId';
import { Problem } from '@/schemas/problem.schema';
import { StatusProblemEnum } from '@/constants/entity.enum.constant';
import convertSlugToId from '@/helpers/convertSlugToId';
import { SubmissionsService } from '@/modules/submissions/submissions.service';
import { UpdateTagDto } from '@/modules/tags/dto/update-tag.dto';

@Injectable()
export class TagsService {
  private readonly logger = new Logger(TagsService.name);
  private _userId: string;

  constructor(
    @InjectModel(Tag.name) private readonly tagModel: Model<Tag>,
    @InjectModel(Problem.name) private readonly problemModel: Model<Problem>,
    @Inject(forwardRef(() => SubmissionsService))
    private readonly submissionsService: SubmissionsService,
  ) {}

  /**
   * Create a new tag
   */
  async create(
    createTagDto: CreateTagDto,
    creatorId: string,
  ): Promise<TagResDto> {
    try {
      // Check if tag with the same name already exists
      const existingTag = await this.tagModel.findOne({
        name: createTagDto.name,
        // createdBy: ensureObjectId(creatorId),
      });

      if (existingTag) {
        throw new ValidationException(ErrorCode.TAG_ALREADY_EXISTS);
      }

      // Create new tag
      const newTag = await this.tagModel.create({
        ...createTagDto,
        name: createTagDto.name,
        createdBy: ensureObjectId(creatorId),
      });

      await newTag.save();

      return plainToInstance(
        TagResDto,
        newTag.toJSON({ flattenObjectIds: true }),
        { enableCircularCheck: true },
      );
    } catch (error) {
      if (error instanceof ValidationException) {
        throw error;
      }
      this.logger.error(`Error creating tag: ${error.message}`, error.stack);
      throw new InternalServerErrorException();
    }
  }

  /**
   * Find all tags (with caching)
   */
  async findMany(
    dto: ListTagDto,
    userId: string,
  ): Promise<OffsetPaginatedDto<TagResDto>> {
    const queries: FilterQuery<Tag> = {};

    if (dto.q) {
      queries.$or = [
        { $text: { $search: dto.q } },
        { name: { $regex: dto.q, $options: 'i' } },
      ];
    }

    if (dto.mine) {
      queries.createdBy = ensureObjectId(userId);
    }

    const [entities, metaDto] = await paginate<Tag>(
      this.tagModel,
      dto,
      queries,
      {
        skipCount: false,
        takeAll: true,
      },
    );

    const res = plainToInstance(
      TagResDto,
      entities.map((tag) => tag.toJSON({ flattenObjectIds: true })),
      { enableCircularCheck: true },
    );

    if (dto.count) {
      for (const tag of res) {
        if (!tag) continue;
        tag.count = await this.problemModel.countDocuments({
          tags: tag._id,
          status: StatusProblemEnum.PUBLIC,
        });
      }
    }

    return new OffsetPaginatedDto(
      res.sort((a, b) => (b.count || 0) - (a.count || 0)),
      metaDto,
    );
  }

  async findOne(slug: string, userId: string): Promise<TagResDto> {
    this._userId = userId;
    const id = convertSlugToId(slug);

    const tag = await this.tagModel.findById(id);
    if (!tag) {
      throw new ValidationException(ErrorCode.TAG_NOT_FOUND);
    }

    // const problemsCount = await this.problemModel.countDocuments({
    //   tags: tag._id,
    //   status: StatusProblemEnum.PUBLIC,
    // });

    // const solvedCount =
    //   await this.submissionsService.countSolvedProblems(userId);

    return plainToInstance(
      TagResDto,
      {
        ...tag.toJSON({ flattenObjectIds: true }),
        // count: problemsCount,
        // solvedCount,
      },
      {
        enableCircularCheck: true,
      },
    );
  }

  async update(
    slug: string,
    dto: UpdateTagDto,
    userId: string,
  ): Promise<TagResDto> {
    const id = convertSlugToId(slug);

    const tag = await this.tagModel.findOne({
      _id: id,
      createdBy: ensureObjectId(userId),
    });

    if (!tag) {
      throw new ValidationException(ErrorCode.TAG_NOT_FOUND);
    }

    tag.name = dto.name ?? tag.name;

    await tag.save();

    return plainToInstance(TagResDto, tag.toJSON({ flattenObjectIds: true }), {
      enableCircularCheck: true,
    });
  }

  async remove(slug: string, userId: string): Promise<void> {
    const id = convertSlugToId(slug);

    const tag = await this.tagModel.findOne({
      _id: id,
      createdBy: ensureObjectId(userId),
    });
    if (!tag) {
      throw new ValidationException(ErrorCode.TAG_NOT_FOUND);
    }

    const count = await this.problemModel.countDocuments({
      tags: tag._id,
    });

    if (count > 0) {
      throw new ValidationException(ErrorCode.TAG_IN_USE_CANNOT_DELETE);
    }

    await this.tagModel.deleteOne({
      _id: id,
    });
  }
}
