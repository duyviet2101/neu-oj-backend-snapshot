import {
  ArrayNotEmpty,
  IsArray,
  IsBoolean,
  IsEnum,
  IsIn,
  IsMongoId,
  IsNotEmpty,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import {
  ProblemDifficultyEnum,
  StatusProblemEnum,
} from '@/constants/entity.enum.constant';

class FileNode {
  @IsNotEmpty()
  @IsString()
  id: string;

  @IsNotEmpty()
  @IsString()
  name: string;

  @IsNotEmpty()
  @IsString()
  @IsIn(['file', 'folder'])
  type: 'file' | 'folder';

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => FileNode)
  children?: FileNode[];
}

class LanguageTemplate {
  @IsOptional()
  @ValidateNested()
  @Type(() => FileNode)
  structure?: FileNode;

  @IsOptional()
  @IsObject()
  files?: { [path: string]: string };
}

class LanguageConfig {
  @IsNotEmpty()
  @IsNumber()
  id: number;

  @IsOptional()
  @ValidateNested()
  @Type(() => LanguageTemplate)
  template?: LanguageTemplate;
}

class MultipleFiles {
  @IsBoolean()
  @IsOptional()
  status: boolean;

  // @ValidateIf((o) => o.status === true)
  // @IsArray()
  // @ArrayNotEmpty({
  //   message: 'languages must have at least one element when status is true.',
  // })
  // @IsString({ each: true })
  // languages: string[];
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

  @IsNotEmpty()
  @IsArray()
  @ArrayNotEmpty()
  @ValidateNested({ each: true })
  @Type(() => LanguageConfig)
  @IsOptional()
  readonly languages?: LanguageConfig[];

  @IsOptional()
  @IsString()
  readonly note: string;

  @IsOptional()
  @IsArray()
  @IsMongoId({ each: true })
  readonly tags: string[];

  @IsEnum(ProblemDifficultyEnum)
  @IsString()
  readonly difficulty: string;

  @IsOptional()
  @IsString()
  @IsEnum(StatusProblemEnum)
  readonly status: string;
}
