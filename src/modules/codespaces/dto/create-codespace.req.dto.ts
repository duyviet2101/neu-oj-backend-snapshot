import {
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import {
  Answer,
  Language,
} from '@/modules/submissions/dto/create-submission.req.dto';

export class CreateCodespaceReqDto {
  @IsOptional()
  @IsString()
  title?: string;

  @ValidateNested()
  @Type(() => Language)
  @IsNotEmpty()
  language: Language;

  @IsBoolean()
  @IsNotEmpty()
  isMultipleFiles: boolean;

  @ValidateNested()
  @Type(() => Answer)
  @IsNotEmpty()
  content: Answer;
}
