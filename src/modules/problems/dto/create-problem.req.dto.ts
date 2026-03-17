import {
  ArrayNotEmpty,
  IsArray,
  IsBoolean,
  IsEnum,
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
import { FileNode } from '@/modules/submissions/dto/create-submission.req.dto';

class LanguageTemplate {
  @IsOptional()
  @ValidateNested()
  @Type(() => FileNode)
  structure?: FileNode;

  @IsOptional()
  @IsObject()
  files?: { [path: string]: string };
}

class LanguageAnswer {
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

  @IsOptional()
  @ValidateNested()
  @Type(() => LanguageAnswer)
  answer?: LanguageAnswer;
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

class AIConversationHistoryDto {
  @IsEnum(['user', 'assistant'])
  role: 'user' | 'assistant';

  @IsString()
  content: string;

  timestamp: Date;
}

class AIMetadataDto {
  @IsBoolean()
  isAIGenerated: boolean;

  @IsString()
  @IsOptional()
  initialPrompt?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AIConversationHistoryDto)
  @IsOptional()
  conversationHistory?: AIConversationHistoryDto[];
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

  @ValidateNested()
  @Type(() => AIMetadataDto)
  @IsOptional()
  aiMetadata?: AIMetadataDto;
}
