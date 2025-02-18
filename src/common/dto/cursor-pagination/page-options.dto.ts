import { IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { DEFAULT_PAGE_LIMIT } from '@/constants/app.constant';
import { Type } from 'class-transformer';

export class PageOptionsDto {
  @IsString()
  @IsOptional()
  afterCursor?: string;

  @IsString()
  @IsOptional()
  beforeCursor?: string;

  @Type(() => Number)
  @IsNumber()
  @IsOptional()
  @Min(1)
  readonly limit?: number = DEFAULT_PAGE_LIMIT;

  @IsString()
  @IsOptional()
  readonly q?: string;
}
