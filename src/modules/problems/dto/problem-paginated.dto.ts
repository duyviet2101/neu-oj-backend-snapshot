import { Expose } from 'class-transformer';
import { OffsetPaginationDto } from '@/common/dto/offset-pagination/offset-pagination.dto';
import { ProblemResDto } from './problem.res.dto';

export class ProblemPaginatedDto {
  @Expose()
  readonly data: ProblemResDto[];

  @Expose()
  pagination: OffsetPaginationDto;

  @Expose()
  solvedCount: number;

  constructor(
    data: ProblemResDto[],
    meta: OffsetPaginationDto,
    solvedCount: number,
  ) {
    this.data = data;
    this.pagination = meta;
    this.solvedCount = solvedCount;
  }
}
