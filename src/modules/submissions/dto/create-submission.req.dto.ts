import {
  IsBoolean,
  IsMongoId,
  IsNumber,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class Language {
  @IsNumber()
  @Type(() => Number)
  id: number;

  @IsString()
  name: string;
}

export class CreateSubmissionReqDto {
  @IsString()
  @IsMongoId()
  problemId: string;

  @IsString()
  @IsMongoId()
  contestId: string;

  @ValidateNested()
  @Type(() => Language)
  language: Language;

  @IsString()
  code: string;

  @IsBoolean()
  @IsOptional()
  isTest: boolean;

  @IsString()
  @IsOptional()
  customInput?: string;

  @IsBoolean()
  @IsOptional()
  isCustomInput?: boolean;
}
