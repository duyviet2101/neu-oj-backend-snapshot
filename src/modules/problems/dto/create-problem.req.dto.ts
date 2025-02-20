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

  @IsArray()
  @IsDefined()
  @IsString({ each: true })
  languages: string[];
}

export class CreateProblemReqDto {
  @IsNotEmpty()
  @IsString()
  readonly name: string;

  @IsNotEmpty()
  @IsString()
  readonly problemStatement: string;

  @IsString()
  @IsOptional()
  readonly inputFormat: string;

  @IsString()
  @IsOptional()
  readonly outputFormat: string;

  @IsString()
  @IsOptional()
  readonly constraints: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => MultipleFiles)
  readonly multipleFiles: { status: boolean; languages: string[] };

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
