import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Problem } from '@/schemas/problem.schema';
import { FilterQuery, Model } from 'mongoose';
import { CreateProblemReqDto } from '@/modules/problems/dto/create-problem.req.dto';
import { ProblemResDto } from '@/modules/problems/dto/problem.res.dto';
import { ListProblemReqDto } from '@/modules/problems/dto/list-problem.req.dto';
import { OffsetPaginatedDto } from '@/common/dto/offset-pagination/paginated.dto';
import { plainToInstance } from 'class-transformer';
import { paginate } from '@/utils/offset-pagination';
import {
  RoleShareProblemEnum,
  StatusProblemEnum,
} from '@/constants/entity.enum.constant';
import { UpdateProblemReqDto } from '@/modules/problems/dto/update-problem.req.dto';
import { ValidationException } from '@/exceptions/validation.exception';
import { ErrorCode } from '@/constants/error-code.constant';

@Injectable()
export class ProblemsService {
  constructor(
    @InjectModel(Problem.name) private problemModel: Model<Problem>,
  ) {}

  async findMany(
    reqDto: ListProblemReqDto,
    userId: string,
  ): Promise<OffsetPaginatedDto<ProblemResDto>> {
    const queries: FilterQuery<Problem> = {
      $or: [
        {
          status: StatusProblemEnum.PUBLIC,
        },
        {
          'sharedWith.user': userId,
        },
        {
          createdBy: userId,
        },
      ],
    };
    if (reqDto.published) {
      queries.status = {
        $ne: StatusProblemEnum.DRAFT,
      };
    }

    const [entities, metaDto] = await paginate<Problem>(
      this.problemModel,
      reqDto,
      queries,
      {
        skipCount: false,
        takeAll: false,
      },
    );

    return new OffsetPaginatedDto(
      plainToInstance(ProblemResDto, entities, { enableCircularCheck: true }),
      metaDto,
    );
  }

  async findOne(slug: string, userId: string): Promise<ProblemResDto> {
    const problem = await this.problemModel.findOne({
      slug,
      $or: [
        {
          status: StatusProblemEnum.PUBLIC,
        },
        {
          'sharedWith.user': userId,
        },
        {
          createdBy: userId,
        },
      ],
    });

    if (!problem) {
      throw new ValidationException(ErrorCode.PROBLEM_NOT_FOUND);
    }

    return plainToInstance(
      ProblemResDto,
      problem.toJSON({ flattenObjectIds: true }),
      { enableCircularCheck: true },
    );
  }

  async create(
    dto: CreateProblemReqDto,
    creatorId: string,
  ): Promise<ProblemResDto> {
    const newProblem = new this.problemModel({
      ...dto,
      createdBy: creatorId,
    });

    const savedProblem = await newProblem.save();

    return plainToInstance(
      ProblemResDto,
      savedProblem.toJSON({
        flattenObjectIds: true,
      }),
      {
        enableCircularCheck: true,
      },
    );
  }

  async update(id: string, dto: UpdateProblemReqDto, updaterId: string) {
    const problem = await this.problemModel.findOne({
      _id: id,
      $or: [
        {
          createdBy: updaterId,
        },
        {
          'sharedWith.user': updaterId,
          'sharedWith.role': RoleShareProblemEnum.EDIT,
        },
      ],
    });

    if (!problem) {
      throw new ValidationException(ErrorCode.PROBLEM_NOT_FOUND);
    }

    const res = await this.problemModel.findOneAndUpdate(
      { _id: id },
      {
        ...dto,
        updatedBy: updaterId,
      },
      {
        new: true,
      },
    );

    return plainToInstance(
      ProblemResDto,
      res.toJSON({
        flattenObjectIds: true,
      }),
      {
        enableCircularCheck: true,
      },
    );
  }

  async delete(id: string, userId: string) {
    const problem = await this.problemModel.findOne({
      _id: id,
      createdBy: userId,
    });

    if (!problem) {
      throw new ValidationException(ErrorCode.PROBLEM_NOT_FOUND);
    }

    await this.problemModel.deleteOne({ _id: id });
  }
}
