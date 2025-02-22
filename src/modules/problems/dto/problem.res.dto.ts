import { Exclude, Expose, Type } from 'class-transformer';
import { TagDocument } from '@/schemas/tag.schema';
import {
  RoleShareProblemEnum,
  StatusProblemEnum,
} from '@/constants/entity.enum.constant';
import { UserResDto } from '@/modules/users/dto/user.res.dto';
import { IsEnum } from 'class-validator';
import { TestCaseResDto } from '@/modules/test-cases/dto/test-case.res.dto';

export class SharedWithDto {
  @Type(() => UserResDto)
  user: UserResDto;

  @IsEnum(RoleShareProblemEnum)
  role: RoleShareProblemEnum;
}

@Exclude()
export class ProblemResDto {
  @Expose()
  _id: string;

  @Expose()
  name: string;

  @Expose()
  problemStatement: string;

  @Expose()
  inputFormat: string;

  @Expose()
  outputFormat: string;

  @Expose()
  constraints: string;

  @Expose()
  multipleFiles: { status: boolean; language: string };

  @Expose()
  note: string;

  @Expose()
  tags: TagDocument[];

  @Expose()
  ACPercent: number;

  @Expose()
  ACCount: number;

  @Expose()
  slug: string;

  @Expose()
  @Type(() => SharedWithDto)
  sharedWith: SharedWithDto[];

  @Expose()
  languages: string[];

  @Expose()
  status: StatusProblemEnum;

  @Expose()
  @Type(() => UserResDto)
  createdBy: UserResDto;

  @Expose()
  createdAt?: Date;

  @Expose()
  @Type(() => UserResDto)
  updatedBy: UserResDto;

  @Expose()
  updatedAt?: Date;

  @Expose()
  @Type(() => TestCaseResDto)
  samples?: TestCaseResDto[];
}
