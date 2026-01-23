import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { AdministratorContestsService } from '@/modules/administrator-contests/administrator-contests.service';
import { CreateContestReqDto } from '@/modules/contests/dto/create-contest.req.dto';
import { CurrentUser } from '@/decorators/current-user.decorator';
import { JwtPayloadType } from '@/modules/auth/types/jwt-payload.type';
import { ContestResDto } from '@/modules/contests/dto/contest.res.dto';
import { ListContestReqDto } from '@/modules/contests/dto/list-contest.req.dto';
import { OffsetPaginatedDto } from '@/common/dto/offset-pagination/paginated.dto';
import { UpdateContestReqDto } from '@/modules/contests/dto/update-contest.req.dto';
import { AddProblemContestReqDto } from '@/modules/contests/dto/add-problem-contest.req.dto';
import { AddModSharedReqDto } from '@/modules/contests/dto/add-mod-shared.req.dto';
import { ReorderProblemContestReqDto } from '@/modules/contests/dto/reorder-problem-contest-req.dto';
import { RemoveExamineeReqDto } from './dto/remove-examinee.req.dto';
import { UpdateTimeSignUpReqDto } from './dto/update-time-sign-up.req.dto';
import { SaveExamineeSettingReqDto } from './dto/save-examinee-setting.req.dto';

@Controller('administrator-contests')
export class AdministratorContestsController {
  constructor(
    private readonly administratorContestService: AdministratorContestsService,
  ) {}

  @Post('')
  async create(
    @Body() dto: CreateContestReqDto,
    @CurrentUser() userToken: JwtPayloadType,
  ): Promise<ContestResDto> {
    return await this.administratorContestService.create(dto, userToken.id);
  }

  @Get()
  async findMany(
    @Query() dto: ListContestReqDto,
    @CurrentUser() userToken: JwtPayloadType,
  ): Promise<OffsetPaginatedDto<ContestResDto>> {
    return this.administratorContestService.findMany(dto, userToken.id);
  }

  @Get(':slug/preview')
  async findOnePreview(
    @Param('slug') slug: string,
    @CurrentUser() userToken: JwtPayloadType,
  ): Promise<ContestResDto> {
    return this.administratorContestService.findOne(slug, userToken.id);
  }

  @Get(':slug')
  async findOne(
    @Param('slug') slug: string,
    @CurrentUser() userToken: JwtPayloadType,
  ): Promise<ContestResDto> {
    return this.administratorContestService.findOne(slug, userToken.id, false);
  }

  @Patch(':slug')
  async update(
    @Param('slug') slug: string,
    @Body() dto: UpdateContestReqDto,
    @CurrentUser() userToken: JwtPayloadType,
  ): Promise<ContestResDto> {
    return this.administratorContestService.update(slug, dto, userToken.id);
  }

  @Delete(':slug')
  async delete(
    @Param('slug') slug: string,
    @CurrentUser() userToken: JwtPayloadType,
  ): Promise<void> {
    return this.administratorContestService.delete(slug, userToken.id);
  }

  @Post(':slug/problems')
  async addProblem(
    @Param('slug') slug: string,
    @Body() dto: AddProblemContestReqDto,
    @CurrentUser() userToken: JwtPayloadType,
  ) {
    return this.administratorContestService.addProblemToContest(
      slug,
      dto,
      userToken.id,
    );
  }

  @Delete(':slug/problems/:problemId')
  async removeProblem(
    @Param('slug') slug: string,
    @Param('problemId') problemId: string,
    @CurrentUser() userToken: JwtPayloadType,
  ) {
    return this.administratorContestService.removeProblemFromContest(
      slug,
      problemId,
      userToken.id,
    );
  }

  @Patch(':slug/problems/reorder')
  async reorderProblems(
    @Param('slug') slug: string,
    @Body() dto: ReorderProblemContestReqDto,
    @CurrentUser() userToken: JwtPayloadType,
  ) {
    return this.administratorContestService.reorderProblemsInContest(
      slug,
      dto,
      userToken.id,
    );
  }

  @Post(':slug/moderators')
  async addModerator(
    @Param('slug') slug: string,
    @Body() dto: AddModSharedReqDto,
    @CurrentUser() userToken: JwtPayloadType,
  ) {
    return this.administratorContestService.addModerators(
      slug,
      dto,
      userToken.id,
    );
  }

  @Delete(':slug/moderators/:modId')
  async removeModerator(
    @Param('slug') slug: string,
    @Param('modId') modId: string,
    @CurrentUser() userToken: JwtPayloadType,
  ) {
    return this.administratorContestService.removeModerator(
      slug,
      userToken.id,
      modId,
    );
  }

  @Get(':slug/leaderboard')
  async getLeaderboard(
    @Param('slug') slug: string,
    @CurrentUser() userToken: JwtPayloadType,
  ) {
    return this.administratorContestService.getLeaderboard(slug, userToken.id);
  }

  @Get(':slug/dataset')
  async getDataset(
    @Param('slug') slug: string,
    @CurrentUser() userToken: JwtPayloadType,
  ) {
    return this.administratorContestService.getDataset(slug, userToken.id);
  }

  @Get(':slug/settings/examinee')
  async getExamineeSettings(
    @Param('slug') slug: string,
    @CurrentUser() userToken: JwtPayloadType,
  ) {
    return this.administratorContestService.getExamineeSettings(
      slug,
      userToken.id,
    );
  }

  @Delete(':slug/settings/examinee')
  async removeExaminee(
    @Param('slug') slug: string,
    @Body() dto: RemoveExamineeReqDto,
    @CurrentUser() userToken: JwtPayloadType,
  ) {
    return this.administratorContestService.removeExaminee(
      slug,
      dto,
      userToken.id,
    );
  }

  @Patch(':slug/settings/examinee/time')
  async updateTimeSignUp(
    @Param('slug') slug: string,
    @Body() dto: UpdateTimeSignUpReqDto,
    @CurrentUser() userToken: JwtPayloadType,
  ) {
    return this.administratorContestService.updateTimeSignUp(
      slug,
      dto,
      userToken.id,
    );
  }

  @Patch(':slug/settings/examinee')
  async saveExamineeSettings(
    @Param('slug') slug: string,
    @Body() dto: SaveExamineeSettingReqDto,
    @CurrentUser() userToken: JwtPayloadType,
  ) {
    return this.administratorContestService.saveExamineeSettings(
      slug,
      dto,
      userToken.id,
    );
  }
}
