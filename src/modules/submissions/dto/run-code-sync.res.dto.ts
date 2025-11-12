import { Exclude, Expose, Type } from 'class-transformer';
import { StatusTestCaseSubmissionEnum } from '@/constants/entity.enum.constant';
import { ValidateNested } from 'class-validator';

@Exclude()
class StatusRunCodeRes {
  @Expose()
  id: StatusTestCaseSubmissionEnum;

  @Expose()
  description: string;
}

@Exclude()
export class RunCodeSyncResDto {
  @Expose()
  'stdout'?: string | null;

  @Expose()
  'time'?: string;

  @Expose()
  'memory'?: number;

  @Expose()
  'stderr'?: string | null;

  @Expose()
  'token': string;

  @Expose()
  'compile_output'?: string | null;

  @Expose()
  'message'?: string | null;

  @Expose()
  @Type(() => StatusRunCodeRes)
  @ValidateNested()
  'status'?: StatusRunCodeRes;

  @Expose()
  'stdin'?: string | null;

  @Expose()
  'expected_output'?: string | null;

  @Expose()
  index?: number | null;

  @Expose()
  images?: Array<{ name: string; url: string }>;
}
