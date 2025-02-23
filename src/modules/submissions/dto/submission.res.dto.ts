import { Exclude, Expose, Type } from 'class-transformer';
import { StatusTestCaseSubmissionEnum } from '@/constants/entity.enum.constant';
import { IsEnum, ValidateNested } from 'class-validator';
import { UserResDto } from '@/modules/users/dto/user.res.dto';

@Exclude()
class TestCase {
  @Expose()
  _id: string;

  @Expose()
  index: number;

  @Expose()
  status: number;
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
  token: string;

  @Expose()
  time?: string;

  @Expose()
  memory?: number;
}

@Exclude()
export class SubmissionResDto {
  @Expose()
  _id: string;

  @Expose()
  problem: string;

  @Expose()
  contest: string;

  @Expose()
  @ValidateNested()
  @Type(() => UserResDto)
  user: UserResDto;

  @Expose()
  language: { id: number; name: string };

  @Expose()
  code: string;

  @Type(() => TestCaseItem)
  @Expose()
  @ValidateNested({ each: true })
  testCases: TestCaseItem[];

  @Expose()
  isTest: boolean;

  @Expose()
  status: string;

  @Expose()
  createdAt: Date;
}
