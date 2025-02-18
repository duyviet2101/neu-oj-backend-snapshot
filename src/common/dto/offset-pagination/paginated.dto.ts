import { Expose } from 'class-transformer';
import { OffsetPaginationDto } from '@/common/dto/offset-pagination/offset-pagination.dto';

export class OffsetPaginatedDto<TData> {
  @Expose()
  readonly data: TData[];
  @Expose()
  pagination: OffsetPaginationDto;

  constructor(data: TData[], meta: OffsetPaginationDto) {
    this.data = data;
    this.pagination = meta;
  }
}
