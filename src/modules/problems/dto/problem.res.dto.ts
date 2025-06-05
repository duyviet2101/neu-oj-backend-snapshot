import { Exclude, Expose, Type } from 'class-transformer';
import { TagDocument } from '@/schemas/tag.schema';
import {
  RoleShareProblemEnum,
  StatusProblemEnum,
  StatusSubmissionEnum,
} from '@/constants/entity.enum.constant';
import { UserResDto } from '@/modules/users/dto/user.res.dto';
import { IsEnum, ValidateNested } from 'class-validator';
import { TestCaseResDto } from '@/modules/test-cases/dto/test-case.res.dto';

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

export class LanguageTemplateResDto {
  @Expose()
  @Type(() => FileNodeResDto)
  @ValidateNested()
  structure?: FileNodeResDto;

  @Expose()
  files?: { [path: string]: string };
}

export class LanguageConfigResDto {
  @Expose()
  id: number;

  @Expose()
  @Type(() => LanguageTemplateResDto)
  @ValidateNested()
  template?: LanguageTemplateResDto;
}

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
  @ValidateNested()
  multipleFiles: { status: boolean; language: string };

  @Expose()
  @Type(() => LanguageConfigResDto)
  @ValidateNested({ each: true })
  languages: LanguageConfigResDto[];

  @Expose()
  note: string;

  @Expose()
  @ValidateNested()
  tags: TagDocument[];

  @Expose()
  ACPercent: number;

  @Expose()
  ACCount: number;

  @Expose()
  slug: string;

  @Expose()
  @Type(() => SharedWithDto)
  @ValidateNested()
  sharedWith: SharedWithDto[];

  @Expose()
  status: StatusProblemEnum;

  @Expose()
  @Type(() => UserResDto)
  @ValidateNested()
  createdBy: UserResDto;

  @Expose()
  createdAt?: Date;

  @Expose()
  @Type(() => UserResDto)
  @ValidateNested()
  updatedBy: UserResDto;

  @Expose()
  updatedAt?: Date;

  @Expose()
  @ValidateNested({ each: true })
  @Type(() => TestCaseResDto)
  samples?: TestCaseResDto[];

  @Expose()
  @IsEnum(StatusSubmissionEnum)
  latestSubmission?: StatusSubmissionEnum;
}
