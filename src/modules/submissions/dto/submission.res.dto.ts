import { Exclude, Expose, Type } from 'class-transformer';
import { UserResDto } from '@/modules/users/dto/user.res.dto';
import {
  ReasonTestCaseSubmissionEnum,
  StatusTestCaseSubmissionEnum,
} from '@/constants/entity.enum.constant';
import { IsEnum } from 'class-validator';

@Exclude()
class TestCase {
  @Expose()
  _id: string;

  @Expose()
  index: number;
}

@Exclude()
class TestCaseItem {
  @Expose()
  @Type(() => TestCase)
  testCase: TestCase;

  @Expose()
  @IsEnum(StatusTestCaseSubmissionEnum)
  status: StatusTestCaseSubmissionEnum;

  @Expose()
  @IsEnum(ReasonTestCaseSubmissionEnum)
  reason: ReasonTestCaseSubmissionEnum;

  @Expose()
  token: string;
}

@Exclude()
export class SubmissionResDto {
  @Expose()
  problem: string;

  @Expose()
  contest: string;

  @Expose()
  @Type(() => UserResDto)
  user: UserResDto;

  @Expose()
  language: { id: number; name: string };

  @Expose()
  code: string;

  @Type(() => TestCaseItem)
  @Expose()
  testCases: TestCaseItem[];

  @Expose()
  isTest: boolean;

  @Expose()
  status: string;

  @Expose()
  createdAt: Date;
}
