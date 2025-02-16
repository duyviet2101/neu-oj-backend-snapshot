import {
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { TagDto } from '@/modules/problems/dto/tag.dto';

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
  @ValidateNested({ each: true })
  @Type(() => TagDto)
  tags: TagDto[];
}
