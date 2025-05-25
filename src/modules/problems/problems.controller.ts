import { Controller } from '@nestjs/common';

@Controller('problems')
export class ProblemsController {
  // constructor(private readonly problemsService: ProblemsService) {}
  // @Get()
  // async findMany(
  //   @Query() reqDto: ListProblemReqDto,
  //   @CurrentUser() userToken: JwtPayloadType,
  // ): Promise<OffsetPaginatedDto<ProblemResDto>> {
  //   const userId = userToken.id;
  //   return this.problemsService.findMany(reqDto, userId);
  // }
  //
  // @Get(':slug')
  // async findOne(
  //   @Param('slug') slug: string,
  //   @CurrentUser() userToken: JwtPayloadType,
  // ): Promise<ProblemResDto> {
  //   const userId = userToken.id;
  //   return this.problemsService.findOne(slug, userId);
  // }
}
