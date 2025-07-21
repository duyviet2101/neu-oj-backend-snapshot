import {
  IsBoolean,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { Type } from 'class-transformer';
import { Xor } from '@/decorators/validators/xor.decorator';

@Xor('source_code', 'additional_files')
export class RunCodeReqDto {
  @IsString()
  @IsOptional()
  source_code?: string;

  @IsString()
  @IsOptional()
  additional_files?: string;

  @Type(() => Number)
  @IsNumber()
  language_id: number;

  @IsString()
  stdin?: string;

  @IsString()
  @IsOptional()
  expected_output?: string;

  @IsBoolean()
  base64_encoded: boolean;

  @IsBoolean()
  wait: boolean;

  @IsString()
  @IsOptional()
  callback_url?: string;

  @IsString()
  @IsOptional()
  @MaxLength(512)
  compiler_options?: string;

  @IsString()
  @IsOptional()
  @MaxLength(512)
  command_line_arguments?: string;

  @Type(() => Number)
  @IsNumber()
  @IsOptional()
  cpu_time_limit?: number;

  @Type(() => Number)
  @IsNumber()
  @IsOptional()
  cpu_extra_time?: number;

  @Type(() => Number)
  @IsNumber()
  @IsOptional()
  memory_limit?: number;
}
