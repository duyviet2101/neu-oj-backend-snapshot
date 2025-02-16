import { Body, Controller, Get, Post } from '@nestjs/common';
import { ProblemsService } from '@/modules/problems/problems.service';
import { CreateProblemReqDto } from '@/modules/problems/dto/create-problem.req.dto';
import { ProblemResDto } from '@/modules/problems/dto/problem.res.dto';

@Controller('problems')
export class ProblemsController {
  constructor(private readonly problemsService: ProblemsService) {}

  @Get()
  async findAll() {
    return this.problemsService.findAll();
  }

  @Post()
  async create(@Body() dto: CreateProblemReqDto): Promise<ProblemResDto> {
    return await this.problemsService.create(dto);
  }
}
