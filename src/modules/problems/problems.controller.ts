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
import { ProblemsService } from '@/modules/problems/problems.service';
import { CreateProblemReqDto } from '@/modules/problems/dto/create-problem.req.dto';
import { ProblemResDto } from '@/modules/problems/dto/problem.res.dto';
import { ListProblemReqDto } from '@/modules/problems/dto/list-problem.req.dto';
import { OffsetPaginatedDto } from '@/common/dto/offset-pagination/paginated.dto';
import { CurrentUser } from '@/decorators/current-user.decorator';
import { JwtPayloadType } from '@/modules/auth/types/jwt-payload.type';
import { UpdateProblemReqDto } from '@/modules/problems/dto/update-problem.req.dto';
import { CreateTestCaseReqDto } from '@/modules/test-cases/dto/create-test-case.req.dto';
import { ListTestCasesReqDto } from '@/modules/test-cases/dto/list-test-cases.req.dto';
import { TestCaseResDto } from '@/modules/test-cases/dto/test-case.res.dto';
import convertSlugToId from '@/helpers/convertSlugToId';
import { UpdateTestCaseReqDto } from '@/modules/test-cases/dto/update-test-case.req.dto';

@Controller('problems')
export class ProblemsController {
  constructor(private readonly problemsService: ProblemsService) {}

  @Get()
  async findMany(
    @Query() reqDto: ListProblemReqDto,
    @CurrentUser() userToken: JwtPayloadType,
  ): Promise<OffsetPaginatedDto<ProblemResDto>> {
    const userId = userToken.id;
    return this.problemsService.findMany(reqDto, userId);
  }

  @Get(':slug')
  async findOne(
    @Param('slug') slug: string,
    @CurrentUser() userToken: JwtPayloadType,
  ): Promise<ProblemResDto> {
    const userId = userToken.id;
    return this.problemsService.findOne(slug, userId);
  }

  @Post()
  async create(
    @Body() dto: CreateProblemReqDto,
    @CurrentUser() userToken: JwtPayloadType,
  ): Promise<ProblemResDto> {
    return await this.problemsService.create(dto, userToken.id);
  }

  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateProblemReqDto,
    @CurrentUser() userToken: JwtPayloadType,
  ): Promise<ProblemResDto> {
    const userId = userToken.id;
    return this.problemsService.update(id, dto, userId);
  }

  @Delete(':id')
  async delete(
    @Param('id') id: string,
    @CurrentUser() userToken: JwtPayloadType,
  ): Promise<void> {
    const userId = userToken.id;
    return this.problemsService.delete(id, userId);
  }

  @Post(':slug/test-cases')
  async createTestCase(
    @Param('slug') slug: string,
    @Body() dto: CreateTestCaseReqDto,
    @CurrentUser() userToken: JwtPayloadType,
  ) {
    return this.problemsService.createTestCase(
      convertSlugToId(slug),
      dto,
      userToken.id,
    );
  }

  @Get(':slug/test-cases')
  async findTestCases(
    @Param('slug') slug: string,
    @Query() dto: ListTestCasesReqDto,
    @CurrentUser() userToken: JwtPayloadType,
  ): Promise<OffsetPaginatedDto<TestCaseResDto>> {
    return this.problemsService.findTestCases(
      convertSlugToId(slug),
      dto,
      userToken.id,
    );
  }

  @Patch(':slug/test-cases/:id')
  async updateTestCase(
    @Param('slug') slug: string,
    @Param('id') id: string,
    @Body() dto: UpdateTestCaseReqDto,
    @CurrentUser() userToken: JwtPayloadType,
  ) {
    return this.problemsService.updateTestCase(
      convertSlugToId(slug),
      id,
      dto,
      userToken.id,
    );
  }

  @Delete(':slug/test-cases/:id')
  async deleteTestCase(
    @Param('slug') slug: string,
    @Param('id') id: string,
    @CurrentUser() userToken: JwtPayloadType,
  ) {
    return this.problemsService.deleteTestCase(
      convertSlugToId(slug),
      id,
      userToken.id,
    );
  }
}
