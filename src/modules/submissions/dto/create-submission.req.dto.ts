import { IsBoolean, IsMongoId, IsNumber, IsString } from 'class-validator';
import { Type } from 'class-transformer';

class Language {
  @IsNumber()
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

  @Type(() => Language)
  language: Language;

  @IsString()
  code: string;

  @IsBoolean()
  isTest: boolean;
}
