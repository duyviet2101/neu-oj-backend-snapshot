import { IsBoolean, IsOptional, IsString } from 'class-validator';

export class CreateTestCaseReqDto {
  @IsString()
  @IsOptional()
  readonly input: string;

  @IsOptional()
  @IsString()
  readonly output: string;

  @IsString()
  @IsOptional()
  readonly explanation: string;

  @IsBoolean()
  @IsOptional()
  readonly isSample: boolean;

  @IsString()
  @IsOptional()
  readonly tag: string;
}
