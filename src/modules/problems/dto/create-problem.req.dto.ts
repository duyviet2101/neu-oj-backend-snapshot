import {
  IsArray,
  IsMongoId,
  IsNotEmpty,
  IsOptional,
  IsString,
} from 'class-validator';

export class CreateProblemReqDto {
  @IsNotEmpty()
  @IsString()
  name: string;

  @IsNotEmpty()
  @IsString()
  problemStatement: string;

  @IsNotEmpty()
  @IsString()
  inputFormat: string;

  @IsNotEmpty()
  @IsString()
  outputFormat: string;

  @IsNotEmpty()
  @IsString()
  constraints: string;

  @IsOptional()
  note: string;

  @IsOptional()
  @IsArray()
  @IsMongoId({ each: true })
  tags: string[];
}
