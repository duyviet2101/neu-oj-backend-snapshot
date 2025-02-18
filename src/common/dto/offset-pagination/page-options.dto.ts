import { IsEnum, IsNumber, IsOptional, IsString, Min } from 'class-validator';
import {
  DEFAULT_CURRENT_PAGE,
  DEFAULT_PAGE_LIMIT,
  Order,
} from '@/constants/app.constant';

export class PageOptionsDto {
  @IsNumber()
  @IsOptional()
  @Min(1)
  readonly limit?: number = DEFAULT_PAGE_LIMIT;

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
