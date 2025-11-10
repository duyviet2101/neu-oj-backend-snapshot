import { Type } from 'class-transformer';
import { IsArray, IsNumber, IsString, ValidateNested } from 'class-validator';

class ProblemContestUpdateDto {
  @IsString()
  problemId: string;

  @IsNumber()
  newIndex: number;
}

export class ReorderProblemContestReqDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProblemContestUpdateDto)
  problems: ProblemContestUpdateDto[];
}
