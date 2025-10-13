import { Exclude, Expose, Type } from 'class-transformer';
import { StatusTestCaseSubmissionEnum } from '@/constants/entity.enum.constant';
import { IsEnum, ValidateNested } from 'class-validator';
import { UserResDto } from '@/modules/users/dto/user.res.dto';

export class FileDetail {
  @Expose()
  fileName: string;

  @Expose()
  languageId: number;

  @Expose()
  languageName: string;
}

export class FileNodeResDto {
  @Expose()
  id: string;

  @Expose()
  name: string;

  @Expose()
  type: 'file' | 'folder';

  @Expose()
  @Type(() => FileNodeResDto)
  @ValidateNested({ each: true })
  children?: FileNodeResDto[];
}

export class AnswerResDto {
  @Expose()
  @Type(() => FileNodeResDto)
  @ValidateNested()
  structure: FileNodeResDto;

  @Expose()
  files: { [path: string]: string };

  @Expose()
  filesDetail?: FileDetail[];
}

@Exclude()
class TestCase {
  @Expose()
  _id: string;

  @Expose()
  input: string;

  @Expose()
  output: string;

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

  @Expose()
  isMultipleFiles: boolean;

  @Expose()
  @Type(() => AnswerResDto)
  @ValidateNested()
  answer?: AnswerResDto;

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
