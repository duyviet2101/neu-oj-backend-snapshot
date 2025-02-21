import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsMongoId,
  IsNotEmpty,
  IsOptional,
  IsString,
  ValidateNested,
  ValidateIf,
  ArrayNotEmpty,
} from 'class-validator';
import { Type } from 'class-transformer';
import { StatusProblemEnum } from '@/constants/entity.enum.constant';

class MultipleFiles {
  @IsBoolean()
  @IsOptional()
  status: boolean;

  @ValidateIf((o) => o.status === true)
  @IsArray()
  @ArrayNotEmpty({
    message: 'languages must have at least one element when status is true.',
  })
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
  readonly multipleFiles: MultipleFiles;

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
