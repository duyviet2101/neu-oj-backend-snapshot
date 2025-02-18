import {
  IsArray,
  IsBoolean,
  IsDefined,
  IsEnum,
  IsMongoId,
  IsNotEmpty,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { StatusProblemEnum } from '@/constants/entity.enum.constant';

class MultipleFiles {
  @IsBoolean()
  @IsDefined()
  status: boolean;

  @IsString()
  @IsDefined()
  language: string;
}

export class CreateProblemReqDto {
  @IsNotEmpty()
  @IsString()
  readonly name: string;

  @IsNotEmpty()
  @IsString()
  readonly problemStatement: string;

  @IsNotEmpty()
  @IsString()
  readonly inputFormat: string;

  @IsNotEmpty()
  @IsString()
  readonly outputFormat: string;

  @IsNotEmpty()
  @IsString()
  readonly constraints: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => MultipleFiles)
  readonly multipleFiles: { status: boolean; language: string };

  @IsOptional()
  @IsString()
  readonly note: string;

  @IsOptional()
  @IsArray()
  @IsMongoId({ each: true })
  readonly tags: string[];

  @IsOptional()
  @IsString()
  @IsEnum(StatusProblemEnum)
  readonly status: string;
}
