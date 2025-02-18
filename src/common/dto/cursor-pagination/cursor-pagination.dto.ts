import { Expose } from 'class-transformer';
import { PageOptionsDto } from '@/common/dto/cursor-pagination/page-options.dto';

export class CursorPaginationDto {
  @Expose()
  readonly limit: number;

  @Expose()
  readonly afterCursor?: string;

  @Expose()
  readonly beforeCursor?: string;

  @Expose()
  readonly totalRecords: number;

  constructor(
    totalRecords: number,
    afterCursor: string,
    beforeCursor: string,
    pageOptions: PageOptionsDto,
  ) {
    this.limit = pageOptions.limit;
    this.afterCursor = afterCursor;
    this.beforeCursor = beforeCursor;
    this.totalRecords = totalRecords;
  }
}
