import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ActionLogsService } from '@/modules/action-logs/action-logs.service';
import { ActionLogResDto } from '@/modules/action-logs/dto/action-log.res.dto';
import { CurrentUser } from '@/decorators/current-user.decorator';
import { JwtPayloadType } from '@/modules/auth/types/jwt-payload.type';
import { AddLogReqDto } from '@/modules/action-logs/dto/add-log.req.dto';

@Controller('action-logs')
export class ActionLogsController {
  constructor(private readonly actionLogsService: ActionLogsService) {}

  @Post('')
  async create(
    @Body() dto: AddLogReqDto,
    @CurrentUser() userToken: JwtPayloadType,
  ): Promise<ActionLogResDto> {
    return await this.actionLogsService.createActionLog(dto, userToken.id);
  }

  @Get('contest/:contestId')
  async getByContestSlug(
    @Param('contestId') contestSlug: string,
  ): Promise<ActionLogResDto[]> {
    // TODO: Add role-based authorization here to ensure only admins can access
    return await this.actionLogsService.getActionLogsByContestSlug(contestSlug);
  }
}
