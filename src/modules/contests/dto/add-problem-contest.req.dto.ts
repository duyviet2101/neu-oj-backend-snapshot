import { IsMongoId, IsOptional, IsString, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class AddProblemContestReqDto {
  @IsMongoId()
  @IsString()
  problemId: string;

  @Type(() => Number)
  @Min(0)
  @IsOptional()
  maxScore: number;
}
