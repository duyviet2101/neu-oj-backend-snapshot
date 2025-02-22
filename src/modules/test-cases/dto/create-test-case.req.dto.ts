import { IsBoolean, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateTestCaseReqDto {
  @IsNotEmpty()
  @IsString()
  readonly input: string;

  @IsNotEmpty()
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
