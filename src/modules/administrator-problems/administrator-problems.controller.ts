import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
  ParseFilePipe,
  FileTypeValidator,
  MaxFileSizeValidator,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ListProblemReqDto } from '@/modules/problems/dto/list-problem.req.dto';
import { CurrentUser } from '@/decorators/current-user.decorator';
import { JwtPayloadType } from '@/modules/auth/types/jwt-payload.type';
import { OffsetPaginatedDto } from '@/common/dto/offset-pagination/paginated.dto';
import { ProblemResDto } from '@/modules/problems/dto/problem.res.dto';
import { CreateProblemReqDto } from '@/modules/problems/dto/create-problem.req.dto';
import { UpdateProblemReqDto } from '@/modules/problems/dto/update-problem.req.dto';
import { CreateTestCaseReqDto } from '@/modules/test-cases/dto/create-test-case.req.dto';
import convertSlugToId from '@/helpers/convertSlugToId';
import { ListTestCasesReqDto } from '@/modules/test-cases/dto/list-test-cases.req.dto';
import { TestCaseResDto } from '@/modules/test-cases/dto/test-case.res.dto';
import { UpdateTestCaseReqDto } from '@/modules/test-cases/dto/update-test-case.req.dto';
import { AdministratorProblemsService } from '@/modules/administrator-problems/administrator-problems.service';
import { AiRefineProblemReqDto } from '../problems/dto/ai-refine-problem.req.dto';

@Controller('administrator-problems')
export class AdministratorProblemsController {
  constructor(
    private readonly administratorProblemsService: AdministratorProblemsService,
  ) {}

  @Get()
  async findMany(
    @Query() reqDto: ListProblemReqDto,
    @CurrentUser() userToken: JwtPayloadType,
  ): Promise<OffsetPaginatedDto<ProblemResDto>> {
    const userId = userToken.id;
    return this.administratorProblemsService.findMany(reqDto, userId);
  }

  @Get(':slug')
  async findOne(
    @Param('slug') slug: string,
    @CurrentUser() userToken: JwtPayloadType,
  ): Promise<ProblemResDto> {
    const userId = userToken.id;
    return this.administratorProblemsService.findOne(slug, userId, false);
  }

  @Get(':slug/preview')
  async findOnePreview(
    @Param('slug') slug: string,
    @CurrentUser() userToken: JwtPayloadType,
  ): Promise<ProblemResDto> {
    const userId = userToken.id;
    return this.administratorProblemsService.findOne(slug, userId);
  }

  @Post('')
  async create(
    @Body() dto: CreateProblemReqDto,
    @CurrentUser() userToken: JwtPayloadType,
  ): Promise<ProblemResDto> {
    return await this.administratorProblemsService.create(dto, userToken.id);
  }

  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateProblemReqDto,
    @CurrentUser() userToken: JwtPayloadType,
  ): Promise<ProblemResDto> {
    const userId = userToken.id;
    return this.administratorProblemsService.update(id, dto, userId);
  }

  @Delete(':id')
  async delete(
    @Param('id') id: string,
    @CurrentUser() userToken: JwtPayloadType,
  ): Promise<void> {
    const userId = userToken.id;
    return this.administratorProblemsService.delete(id, userId);
  }

  @Post(':slug/test-cases')
  async createTestCase(
    @Param('slug') slug: string,
    @Body() dto: CreateTestCaseReqDto,
    @CurrentUser() userToken: JwtPayloadType,
  ) {
    return this.administratorProblemsService.createTestCase(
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
    return this.administratorProblemsService.findTestCases(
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
    return this.administratorProblemsService.updateTestCase(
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
    return this.administratorProblemsService.deleteTestCase(
      convertSlugToId(slug),
      id,
      userToken.id,
    );
  }

  @Post(':slug/test-cases-from-zip')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: {
        fileSize: 10 * 1024 * 1024,
      },
    }),
  )
  async createTestCasesFromZip(
    @Param('slug') slug: string,
    @UploadedFile(
      new ParseFilePipe({
        fileIsRequired: true,
        validators: [
          new FileTypeValidator({
            fileType: /(zip|application\/zip|application\/x-zip-compressed)/,
          }),
          new MaxFileSizeValidator({
            maxSize: 10 * 1024 * 1024,
          }),
        ],
      }),
    )
    file: Express.Multer.File,
    @CurrentUser() userToken: JwtPayloadType,
  ) {
    return this.administratorProblemsService.createTestCasesFromZip(
      convertSlugToId(slug),
      file,
      userToken.id,
    );
  }

  @Patch(':slug/ai-refine')
  async aiRefineProblem(
    @Param('slug') slug: string,
    @Body() dto: AiRefineProblemReqDto,
    @CurrentUser() userToken: JwtPayloadType,
  ): Promise<ProblemResDto> {
    return this.administratorProblemsService.aiRefineProblem(
      slug,
      dto.prompt,
      userToken.id,
    );
  }
}
