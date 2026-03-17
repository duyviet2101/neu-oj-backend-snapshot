import { Body, Controller, Get, Param, Post, Put, Query } from '@nestjs/common';
import { SubmissionsService } from '@/modules/submissions/submissions.service';
import { RunCodeReqDto } from '@/modules/submissions/dto/run-code.req.dto';
import { RunCodeAsyncResDto } from '@/modules/submissions/dto/run-code-async.res.dto';
import { Public } from '@/decorators/public.decorator';
import {
  CreateSubmissionReqDto,
  Language,
} from '@/modules/submissions/dto/create-submission.req.dto';
import { CurrentUser } from '@/decorators/current-user.decorator';
import { JwtPayloadType } from '@/modules/auth/types/jwt-payload.type';
import { SubmissionResDto } from '@/modules/submissions/dto/submission.res.dto';
import { ListSubmissionUserReqDto } from '@/modules/submissions/dto/list-submission-user.req.dto';
import { OffsetPaginatedDto } from '@/common/dto/offset-pagination/paginated.dto';
import { RunCodeSyncResDto } from '@/modules/submissions/dto/run-code-sync.res.dto';
import { ListSubmissionProblemReqDto } from '@/modules/submissions/dto/list-submission-problem.req.dto';
import { DownloadContestSubmissionResDto } from '@/modules/submissions/dto/download-contest-submission.res.dto';
import { Throttle } from '@nestjs/throttler';
import { AuthOptional } from '@/decorators/auth-optional.decorator';

@Controller('submissions')
export class SubmissionsController {
  constructor(private readonly submissionsService: SubmissionsService) {}

  @Get('')
  async getSubmissionsUser(
    @Query() dto: ListSubmissionUserReqDto,
    @CurrentUser() userToken: JwtPayloadType,
  ): Promise<OffsetPaginatedDto<SubmissionResDto>> {
    return this.submissionsService.getSubmissionsUser(dto, userToken.id);
  }

  @Post('run-code')
  @AuthOptional()
  @Throttle({
    default: {
      limit: 10,
      ttl: 20000,
    },
  })
  async runCode(
    @Body() dto: RunCodeReqDto,
  ): Promise<RunCodeAsyncResDto | RunCodeSyncResDto> {
    return this.submissionsService.runCode(dto);
  }

  @Public()
  @Put('callback-run-code')
  async callbackRunCode(@Body() dto: any): Promise<void> {
    return this.submissionsService.callbackRunCode(dto);
  }

  @Get('languages')
  async getLanguages(): Promise<Language[]> {
    return this.submissionsService.getLanguages();
  }

  @Post()
  async createSubmission(
    @Body() dto: CreateSubmissionReqDto,
    @CurrentUser() userToken: JwtPayloadType,
  ): Promise<SubmissionResDto> {
    return this.submissionsService.createSubmission(dto, userToken.id);
  }

  @Post('test')
  @AuthOptional()
  async createTestSubmission(
    @Body() dto: CreateSubmissionReqDto,
    @CurrentUser() userToken: JwtPayloadType,
  ) {
    // 693c2641aae56b84eaf0e189 : Smart test ID
    return this.submissionsService.createTestSubmission(
      dto,
      userToken?.id || '693c2641aae56b84eaf0e189',
    );
  }

  @Post('re-run/contest/:contestSlug')
  async reRunSubmissionInContest(
    @Param('contestSlug') contestSlug: string,
    @CurrentUser() userToken: JwtPayloadType,
  ) {
    return this.submissionsService.reRunSubmissionsInContest(
      contestSlug,
      userToken.id,
    );
  }

  @Get('queue-status/contest/:contestSlug')
  async getQueueStatus(
    @Param('contestSlug') contestSlug: string,
    @CurrentUser() userToken: JwtPayloadType,
  ) {
    return await this.submissionsService.getQueueStatus(
      contestSlug,
      userToken.id,
    );
  }

  @Get('run-code/:token')
  async getResultRunCode(@Param('token') token: string) {
    return this.submissionsService.getResultRunCode(token);
  }

  @Get('problems')
  async getSubmissionsProblem(
    @Query() dto: ListSubmissionProblemReqDto,
    @CurrentUser() userToken: JwtPayloadType,
  ): Promise<OffsetPaginatedDto<SubmissionResDto>> {
    return this.submissionsService.getSubmissionsProblem(
      dto.slug,
      userToken.id,
    );
  }

  @Get('problems/:id')
  async getSubmissionProblem(
    @Param('id') submissionId: string,
    @CurrentUser() userToken: JwtPayloadType,
  ): Promise<SubmissionResDto> {
    return this.submissionsService.getSubmissionProblem(
      submissionId,
      userToken.id,
    );
  }

  @Get(':id')
  async getSubmission(
    @Param('id') submissionId: string,
    @CurrentUser() userToken: JwtPayloadType,
  ): Promise<SubmissionResDto> {
    return this.submissionsService.getSubmission(submissionId, userToken.id);
  }

  @Get('latest/contest/:contestSlug/problem/:problemSlug')
  async getLatestUserSubmissionForProblemInContest(
    @Param('contestSlug') contestSlug: string,
    @Param('problemSlug') problemSlug: string,
    @CurrentUser() userToken: JwtPayloadType,
  ): Promise<SubmissionResDto> {
    return await this.submissionsService.getLatestUserSubmissionInContestProblem(
      userToken.id,
      problemSlug,
      contestSlug,
    );
  }

  @Get('latest/problem/:problemSlug')
  async getLastestUserSubmissionInProblem(
    @Param('problemSlug') problemSlug: string,
    @CurrentUser() userToken: JwtPayloadType,
  ): Promise<SubmissionResDto> {
    return await this.submissionsService.getLastestUserSubmissionInProblem(
      userToken.id,
      problemSlug,
    );
  }

  @Get('contest/:contestSlug/user/:userId')
  async getUserSubmissionsInContest(
    @Param('contestSlug') contestSlug: string,
    @Param('userId') userId: string,
    @CurrentUser() userToken: JwtPayloadType,
  ) {
    return await this.submissionsService.getUserSubmissionsInContest(
      userId,
      contestSlug,
      userToken.id,
    );
  }

  @Get('contest/:contestSlug/download')
  async downloadContestSubmission(
    @Param('contestSlug') contestSlug: string,
    @CurrentUser() userToken: JwtPayloadType,
  ): Promise<DownloadContestSubmissionResDto> {
    return await this.submissionsService.downloadContestSubmission(
      { contestSlug },
      userToken.id,
    );
  }
}
