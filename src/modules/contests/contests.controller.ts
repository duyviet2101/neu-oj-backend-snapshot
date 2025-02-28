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
import { ContestsService } from '@/modules/contests/contests.service';
import { CreateContestReqDto } from '@/modules/contests/dto/create-contest.req.dto';
import { CurrentUser } from '@/decorators/current-user.decorator';
import { JwtPayloadType } from '@/modules/auth/types/jwt-payload.type';
import { ContestResDto } from '@/modules/contests/dto/contest.res.dto';
import { ListContestReqDto } from '@/modules/contests/dto/list-contest.req.dto';
import { OffsetPaginatedDto } from '@/common/dto/offset-pagination/paginated.dto';
import { UpdateContestReqDto } from '@/modules/contests/dto/update-contest.req.dto';
import { AddProblemContestReqDto } from '@/modules/contests/dto/add-problem-contest.req.dto';
import { AddModSharedReqDto } from '@/modules/contests/dto/add-mod-shared.req.dto';

@Controller('contests')
export class ContestsController {
  constructor(private readonly contestsService: ContestsService) {}

  @Post()
  async create(
    @Body() dto: CreateContestReqDto,
    @CurrentUser() userToken: JwtPayloadType,
  ): Promise<ContestResDto> {
    return await this.contestsService.create(dto, userToken.id);
  }

  @Get()
  async findMany(
    @Query() dto: ListContestReqDto,
    @CurrentUser() userToken: JwtPayloadType,
  ): Promise<OffsetPaginatedDto<ContestResDto>> {
    return this.contestsService.findMany(dto, userToken.id);
  }

  @Get(':slug')
  async findOne(
    @Param('slug') slug: string,
    @CurrentUser() userToken: JwtPayloadType,
  ): Promise<ContestResDto> {
    return this.contestsService.findOne(slug, userToken.id);
  }

  @Patch(':slug')
  async update(
    @Param('slug') slug: string,
    @Body() dto: UpdateContestReqDto,
    @CurrentUser() userToken: JwtPayloadType,
  ): Promise<ContestResDto> {
    return this.contestsService.update(slug, dto, userToken.id);
  }

  @Delete(':slug')
  async delete(
    @Param('slug') slug: string,
    @CurrentUser() userToken: JwtPayloadType,
  ): Promise<void> {
    return this.contestsService.delete(slug, userToken.id);
  }

  @Post(':slug/problems')
  async addProblem(
    @Param('slug') slug: string,
    @Body() dto: AddProblemContestReqDto,
    @CurrentUser() userToken: JwtPayloadType,
  ) {
    return this.contestsService.addProblemToContest(slug, dto, userToken.id);
  }

  @Delete(':slug/problems/:problemId')
  async removeProblem(
    @Param('slug') slug: string,
    @Param('problemId') problemId: string,
    @CurrentUser() userToken: JwtPayloadType,
  ) {
    return this.contestsService.removeProblemFromContest(
      slug,
      problemId,
      userToken.id,
    );
  }

  @Post(':slug/moderators')
  async addModerator(
    @Param('slug') slug: string,
    @Body() dto: AddModSharedReqDto,
    @CurrentUser() userToken: JwtPayloadType,
  ) {
    return this.contestsService.addModerators(slug, dto, userToken.id);
  }

  @Delete(':slug/moderators/:modId')
  async removeModerator(
    @Param('slug') slug: string,
    @Param('modId') modId: string,
    @CurrentUser() userToken: JwtPayloadType,
  ) {
    return this.contestsService.removeModerator(slug, userToken.id, modId);
  }

  @Post(':slug/sign-up')
  async signUp(
    @Param('slug') slug: string,
    @CurrentUser() userToken: JwtPayloadType,
  ) {
    return this.contestsService.signUpContest(slug, userToken.id);
  }

  @Get(':slug/leaderboard')
  async getLeaderboard(
    @Param('slug') slug: string,
    @CurrentUser() userToken: JwtPayloadType,
  ) {
    return this.contestsService.getLeaderboard(slug, userToken.id);
  }
}
