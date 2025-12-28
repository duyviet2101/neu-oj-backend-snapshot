import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Codespace } from '@/schemas/codespace.schema';
import { CreateCodespaceReqDto } from '@/modules/codespaces/dto/create-codespace.req.dto';
import { UpdateCodespaceReqDto } from '@/modules/codespaces/dto/update-codespace.req.dto';
import { CodespaceResDto } from '@/modules/codespaces/dto/codespace.res.dto';
import { plainToInstance } from 'class-transformer';
import { ValidationException } from '@/exceptions/validation.exception';
import { ErrorCode } from '@/constants/error-code.constant';

@Injectable()
export class CodespacesService {
  private readonly logger = new Logger(CodespacesService.name);

  constructor(
    @InjectModel(Codespace.name) private codespaceModel: Model<Codespace>,
  ) {}

  async create(dto: CreateCodespaceReqDto): Promise<CodespaceResDto> {
    try {
      const newCodespace = new this.codespaceModel({
        ...dto,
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

      // Increment view count
      await this.codespaceModel.updateOne(
        { _id: id },
        { $inc: { viewCount: 1 } },
      );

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
  ): Promise<CodespaceResDto> {
    try {
      const codespace = await this.codespaceModel.findById(id).exec();

      if (!codespace) {
        throw new ValidationException(ErrorCode.CODESPACE_NOT_FOUND);
      }

      const updatedCodespace = await this.codespaceModel.findByIdAndUpdate(
        id,
        { ...dto },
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
}
