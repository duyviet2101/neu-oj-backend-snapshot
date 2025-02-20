import { Body, Controller, Get, Post, Query, Req } from '@nestjs/common';
import { ProblemsService } from '@/modules/problems/problems.service';
import { CreateProblemReqDto } from '@/modules/problems/dto/create-problem.req.dto';
import { ProblemResDto } from '@/modules/problems/dto/problem.res.dto';
import { ListProblemReqDto } from '@/modules/problems/dto/list-problem.req.dto';
import { OffsetPaginatedDto } from '@/common/dto/offset-pagination/paginated.dto';
import { Public } from '@/decorators/public.decorator';
import { Request } from 'express';
import { CurrentUser } from '@/decorators/current-user.decorator';
import { JwtPayloadType } from '@/modules/auth/types/jwt-payload.type';

@Controller('problems')
export class ProblemsController {
  constructor(private readonly problemsService: ProblemsService) {}

  @Public()
  @Get()
  async findMany(
    @Query() reqDto: ListProblemReqDto,
  ): Promise<OffsetPaginatedDto<ProblemResDto>> {
    return this.problemsService.findMany(reqDto);
  }

  @Post()
  async create(
    @Body() dto: CreateProblemReqDto,
    @CurrentUser() userToken: JwtPayloadType,
  ): Promise<ProblemResDto> {
    return await this.problemsService.create(dto, userToken.id);
  }
}
