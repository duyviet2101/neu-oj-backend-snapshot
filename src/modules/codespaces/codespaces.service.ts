import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model } from 'mongoose';
import { Codespace } from '@/schemas/codespace.schema';
import { CreateCodespaceReqDto } from '@/modules/codespaces/dto/create-codespace.req.dto';
import { UpdateCodespaceReqDto } from '@/modules/codespaces/dto/update-codespace.req.dto';
import { CodespaceResDto } from '@/modules/codespaces/dto/codespace.res.dto';
import { plainToInstance } from 'class-transformer';
import { ValidationException } from '@/exceptions/validation.exception';
import { ErrorCode } from '@/constants/error-code.constant';
import { ensureObjectId } from '@/helpers/ensureObjectId';
import { ListCodespaceReqDto } from './dto/list-codespace.req.dto';
import { OffsetPaginatedDto } from '@/common/dto/offset-pagination/paginated.dto';
import { paginate } from '@/utils/offset-pagination';

@Injectable()
export class CodespacesService {
  private readonly logger = new Logger(CodespacesService.name);

  constructor(
    @InjectModel(Codespace.name) private codespaceModel: Model<Codespace>,
  ) {}

  async create(
    dto: CreateCodespaceReqDto,
    userId?: string,
  ): Promise<CodespaceResDto> {
    try {
      const newCodespace = new this.codespaceModel({
        ...dto,
        lastEditedBy: userId ? ensureObjectId(userId) : null,
        createdBy: userId ? ensureObjectId(userId) : null,
      });

      const savedCodespace = await newCodespace.save();

      return plainToInstance(
        CodespaceResDto,
        savedCodespace.toJSON({ flattenObjectIds: true }),
        { enableCircularCheck: true },
      );
    } catch (error) {
      this.logger.error(
        `Error creating codespace: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  async findOne(id: string): Promise<CodespaceResDto> {
    try {
      const codespace = await this.codespaceModel.findById(id).exec();

      if (!codespace) {
        throw new ValidationException(ErrorCode.CODESPACE_NOT_FOUND);
      }

      // Increment view count - cost too much performance
      // await this.codespaceModel.updateOne(
      //   { _id: id },
      //   { $inc: { viewCount: 1 } },
      // );

      return plainToInstance(
        CodespaceResDto,
        codespace.toJSON({ flattenObjectIds: true }),
        { enableCircularCheck: true },
      );
    } catch (error) {
      this.logger.error(
        `Error finding codespace: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  async update(
    id: string,
    dto: UpdateCodespaceReqDto,
    userId?: string,
  ): Promise<CodespaceResDto> {
    try {
      const codespace = await this.codespaceModel.findById(id).exec();

      if (!codespace) {
        throw new ValidationException(ErrorCode.CODESPACE_NOT_FOUND);
      }

      const updatedCodespace = await this.codespaceModel.findByIdAndUpdate(
        id,
        { ...dto, lastEditedBy: userId ? ensureObjectId(userId) : null },
        { new: true },
      );

      return plainToInstance(
        CodespaceResDto,
        updatedCodespace.toJSON({ flattenObjectIds: true }),
        { enableCircularCheck: true },
      );
    } catch (error) {
      this.logger.error(
        `Error updating codespace: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  async delete(id: string): Promise<void> {
    try {
      const codespace = await this.codespaceModel.findById(id).exec();

      if (!codespace) {
        throw new ValidationException(ErrorCode.CODESPACE_NOT_FOUND);
      }

      await this.codespaceModel.findByIdAndDelete(id);
    } catch (error) {
      this.logger.error(
        `Error deleting codespace: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  async findMyCodespaces(
    userId: string,
    dto: ListCodespaceReqDto,
  ): Promise<OffsetPaginatedDto<CodespaceResDto>> {
    const queries: FilterQuery<Codespace> = {
      $or: [
        {
          createdBy: userId,
        },
      ],
    };

    const [entities, metaDto] = await paginate<Codespace>(
      this.codespaceModel,
      dto,
      queries,
      {
        skipCount: false,
        takeAll: false,
        projection: '-content',
      },
    );

    return new OffsetPaginatedDto(
      plainToInstance(
        CodespaceResDto,
        entities.map((codespace) =>
          codespace.toJSON({ flattenObjectIds: true }),
        ),
        { enableCircularCheck: true },
      ),
      metaDto,
    );
  }
}
