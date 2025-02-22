import {
  IsBoolean,
  IsDate,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { IsFutureDate } from '@/decorators/validators/is-future-date.decorator';
import { IsAfter } from '@/decorators/validators/is-after-date.decorator';

export class CreateContestReqDto {
  @IsString()
  @IsNotEmpty()
  readonly name: string;

  @IsString()
  @IsOptional()
  readonly description: string;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  @IsFutureDate()
  readonly startTime: Date;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  @IsAfter('startTime')
  readonly endTime: Date;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  readonly duration: number;

  @IsOptional()
  @IsBoolean()
  readonly canReview: boolean;
}
