import { Expose } from 'class-transformer';
import { CursorPaginationDto } from '@/common/dto/cursor-pagination/cursor-pagination.dto';

export class CursorPaginatedDto<TData> {
  @Expose()
  readonly data: TData[];

  @Expose()
  pagination: CursorPaginationDto;

  constructor(data: TData[], meta: CursorPaginationDto) {
    this.data = data;
    this.pagination = meta;
  }
}
