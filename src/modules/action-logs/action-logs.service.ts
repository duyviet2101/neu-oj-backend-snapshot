import { forwardRef, Inject, Injectable } from '@nestjs/common';
import { AddLogReqDto } from '@/modules/action-logs/dto/add-log.req.dto';
import { Model } from 'mongoose';
import { ActionLog } from '@/schemas/action-log.schema';
import { InjectModel } from '@nestjs/mongoose';
import { ActionLogResDto } from '@/modules/action-logs/dto/action-log.res.dto';
import { plainToInstance } from 'class-transformer';
import { ActionLogsGateway } from '@/modules/action-logs/action-logs.gateway';
import convertSlugToId from '@/helpers/convertSlugToId';

@Injectable()
export class ActionLogsService {
  constructor(
    @InjectModel(ActionLog.name)
    private readonly actionLogModel: Model<ActionLog>,
    @Inject(forwardRef(() => ActionLogsGateway))
    private readonly actionLogsGateway: ActionLogsGateway,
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

      const actionLogRes = plainToInstance(
        ActionLogResDto,
        newLog.toJSON({ flattenObjectIds: true }),
        { enableImplicitConversion: true },
      );

      // Emit real-time notification to admin clients
      this.actionLogsGateway.notifyAdminNewActionLog(dto.contestId, {
        ...actionLogRes,
        userId,
        timestamp: new Date(),
      });

      return actionLogRes;
    } catch (error) {
      console.error('Error creating action log:', error);
      throw error;
    }
  }

  async getActionLogsByContestSlug(
    contestSlug: string,
  ): Promise<ActionLogResDto[]> {
    try {
      const contestId = convertSlugToId(contestSlug);

      const logs = await this.actionLogModel
        .find({ contest: contestId })
        .populate('user', 'username email')
        .sort({ createdAt: -1 })
        .exec();

      return logs.map((log) =>
        plainToInstance(
          ActionLogResDto,
          log.toJSON({ flattenObjectIds: true }),
          { enableImplicitConversion: true },
        ),
      );
    } catch (error) {
      console.error('Error getting action logs by contest ID:', error);
      throw error;
    }
  }
}
