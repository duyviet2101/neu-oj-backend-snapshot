import { Exclude, Expose, Type } from 'class-transformer';
import { ValidateNested } from 'class-validator';
import { AnswerResDto } from './submission.res.dto';

@Exclude()
class ProblemSubmissionDto {
  @Expose()
  index: string;

  @Expose()
  problemName: string;

  @Expose()
  language: { id: number; name: string };

  @Expose()
  code?: string;

  @Expose()
  isMultipleFiles: boolean;

  @Expose()
  @Type(() => AnswerResDto)
  @ValidateNested()
  answer?: AnswerResDto;

  @Expose()
  createdAt: Date;
}

@Exclude()
export class DownloadContestSubmissionResDto {
  @Expose()
  contestName: string;

  @Expose()
  @Type(() => ProblemSubmissionDto)
  @ValidateNested({ each: true })
  submissions: ProblemSubmissionDto[];
}
