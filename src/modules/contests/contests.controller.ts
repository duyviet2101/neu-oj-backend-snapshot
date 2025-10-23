import { Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ContestsService } from '@/modules/contests/contests.service';
import { CurrentUser } from '@/decorators/current-user.decorator';
import { JwtPayloadType } from '@/modules/auth/types/jwt-payload.type';
import { ContestResDto } from '@/modules/contests/dto/contest.res.dto';
import { ListContestReqDto } from '@/modules/contests/dto/list-contest.req.dto';
import { OffsetPaginatedDto } from '@/common/dto/offset-pagination/paginated.dto';

@Controller('contests')
export class ContestsController {
  constructor(private readonly contestsService: ContestsService) {}
  @Get()
  async findMany(
    @Query() dto: ListContestReqDto,
    @CurrentUser() userToken: JwtPayloadType,
  ): Promise<OffsetPaginatedDto<ContestResDto>> {
    return this.contestsService.findMany(dto, userToken?.id);
  }

  @Get(':slug')
  async findOne(
    @Param('slug') slug: string,
    @CurrentUser() userToken: JwtPayloadType,
  ): Promise<ContestResDto> {
    return this.contestsService.findOne(slug, userToken.id);
  }

  @Post(':slug/sign-up')
  async signUp(
    @Param('slug') slug: string,
    @Query('password') password: string,
    @CurrentUser() userToken: JwtPayloadType,
  ) {
    return this.contestsService.signUpContest(slug, password, userToken.id);
  }

  @Post(':slug/leave')
  async leaveContest(
    @Param('slug') slug: string,
    @CurrentUser() userToken: JwtPayloadType,
  ) {
    return this.contestsService.leaveContest(slug, userToken.id);
  }
}
