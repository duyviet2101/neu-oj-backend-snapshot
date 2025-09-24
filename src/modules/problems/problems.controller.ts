import { Controller, Get, Param, Query, UseInterceptors } from '@nestjs/common';
import { ProblemsService } from '@/modules/problems/problems.service';
import { ListProblemReqDto } from '@/modules/problems/dto/list-problem.req.dto';
import { CurrentUser } from '@/decorators/current-user.decorator';
import { JwtPayloadType } from '@/modules/auth/types/jwt-payload.type';
import { OffsetPaginatedDto } from '@/common/dto/offset-pagination/paginated.dto';
import { ProblemResDto } from '@/modules/problems/dto/problem.res.dto';
import { CacheInterceptor } from '@nestjs/cache-manager';

@Controller('problems')
export class ProblemsController {
  constructor(private readonly problemsService: ProblemsService) {}

  @Get()
  @UseInterceptors(CacheInterceptor)
  async findMany(
    @Query() reqDto: ListProblemReqDto,
    @CurrentUser() userToken: JwtPayloadType,
  ): Promise<OffsetPaginatedDto<ProblemResDto>> {
    const userId = userToken.id;
    return this.problemsService.findMany(reqDto, userId);
  }

  @Get(':slug')
  @UseInterceptors(CacheInterceptor)
  async findOne(
    @Param('slug') slug: string,
    @CurrentUser() userToken: JwtPayloadType,
  ): Promise<ProblemResDto> {
    const userId = userToken.id;
    return this.problemsService.findOne(slug, userId);
  }
}
