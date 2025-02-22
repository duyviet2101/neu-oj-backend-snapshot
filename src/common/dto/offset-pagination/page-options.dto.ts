import {
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';
import {
  DEFAULT_CURRENT_PAGE,
  DEFAULT_PAGE_LIMIT,
  DEFAULT_MAX_PAGE_LIMIT,
  Order,
} from '@/constants/app.constant';
import { Transform, Type } from 'class-transformer';

export class PageOptionsDto {
  @Type(() => Number)
  @IsNumber()
  @IsOptional()
  @Min(1)
  @Transform(({ value }) =>
    value > DEFAULT_MAX_PAGE_LIMIT ? DEFAULT_MAX_PAGE_LIMIT : value,
  )
  limit?: number = DEFAULT_PAGE_LIMIT;

  @Type(() => Number)
  @IsNumber()
  @IsOptional()
  @Min(1)
  readonly page?: number = DEFAULT_CURRENT_PAGE;

  @IsString()
  @IsOptional()
  readonly q?: string;

  @IsEnum(Order)
  @IsOptional()
  readonly order?: Order = Order.ASC;

  get offset() {
    return this.page ? (this.page - 1) * this.limit : 0;
  }
}
