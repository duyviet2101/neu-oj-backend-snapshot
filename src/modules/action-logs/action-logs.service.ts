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
        contest: convertSlugToId(dto.contestSlug),
        problem: dto.problemSlug ? convertSlugToId(dto.problemSlug) : undefined,
        user: userId,
        type: dto.type,
      });

      await newLog.save();

      // Sử dụng lean query để tránh autopopulate
      const populatedLog = await this.actionLogModel
        .findById(newLog._id)
        .lean()
        .populate('user', 'name email')
        .populate('contest', 'name slug')
        .populate('problem', 'name slug')
        .exec();

      const actionLogRes = plainToInstance(ActionLogResDto, populatedLog, {
        enableImplicitConversion: true,
      });

      this.actionLogsGateway.notifyAdminNewActionLog(
        convertSlugToId(dto.contestSlug),
        actionLogRes,
      );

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
        .lean()
        .populate('user', 'name email')
        .populate('contest', 'name slug')
        .populate('problem', 'name slug')
        .sort({ createdAt: -1 })
        .exec();

      return logs.map((log) =>
        plainToInstance(ActionLogResDto, log, {
          enableImplicitConversion: true,
        }),
      );
    } catch (error) {
      console.error('Error getting action logs by contest ID:', error);
      throw error;
    }
  }
}
