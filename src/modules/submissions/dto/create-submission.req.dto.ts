import {
  IsArray,
  IsBoolean,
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

export class FileNode {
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

class FileDetail {
  @IsNotEmpty()
  @IsString()
  fileName: string;

  @IsNotEmpty()
  @IsNumber()
  languageId: number;

  @IsNotEmpty()
  @IsString()
  languageName: string;
}

export class Answer {
  @IsNotEmpty()
  @ValidateNested()
  @Type(() => FileNode)
  structure: FileNode;

  @IsNotEmpty()
  @IsObject()
  files: { [path: string]: string };

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => FileDetail)
  filesDetail?: FileDetail[];

  @IsOptional()
  @IsString()
  currentFile?: string;
}

export class Language {
  @IsNumber()
  @Type(() => Number)
  id: number;

  @IsString()
  name: string;
}

export class CreateSubmissionReqDto {
  @IsBoolean()
  @IsOptional()
  inContest?: boolean = true;

  @IsString()
  @IsMongoId()
  problemId: string;

  @IsString()
  @IsMongoId()
  @IsOptional()
  contestId?: string;

  @IsBoolean()
  isMultipleFiles: boolean;

  @ValidateNested()
  @Type(() => Language)
  language: Language;

  @IsString()
  @IsOptional()
  code?: string = '';

  @IsOptional()
  @ValidateNested()
  @Type(() => Answer)
  answer?: Answer;

  @IsBoolean()
  @IsOptional()
  isTest?: boolean;

  @IsString()
  @IsOptional()
  customInput?: string;

  @IsBoolean()
  @IsOptional()
  isCustomInput?: boolean;
}
