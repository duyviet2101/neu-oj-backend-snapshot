import { Injectable } from '@nestjs/common';
import { AddLogReqDto } from '@/modules/action-logs/dto/add-log.req.dto';
import { Model } from 'mongoose';
import { ActionLog } from '@/schemas/action-log.schema';
import { InjectModel } from '@nestjs/mongoose';
import { ActionLogResDto } from '@/modules/action-logs/dto/action-log.res.dto';
import { plainToInstance } from 'class-transformer';

@Injectable()
export class ActionLogsService {
  constructor(
    @InjectModel(ActionLog.name)
    private readonly actionLogModel: Model<ActionLog>,
  ) {}

  async createActionLog(
    dto: AddLogReqDto,
    userId: string,
  ): Promise<ActionLogResDto> {
    try {
      const newLog = await this.actionLogModel.create({
        contest: dto.contestId,
        problem: dto.problemId,
        user: userId,
        type: dto.type,
      });

      await newLog.save();

      return plainToInstance(
        ActionLogResDto,
        newLog.toJSON({ flattenObjectIds: true }),
        { enableImplicitConversion: true },
      );
    } catch (error) {
      console.error('Error creating action log:', error);
    }
  }
}
