import { Exclude, Expose } from 'class-transformer';
import { TagDocument } from '@/schemas/tag.schema';
import { UserDocument } from '@/schemas/user.schema';
import {
  RoleShareProblemEnum,
  StatusProblemEnum,
} from '@/constants/entity.enum.constant';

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
  sharedWith: { user: UserDocument; role: RoleShareProblemEnum }[];

  @Expose()
  languages: string[];

  @Expose()
  status: StatusProblemEnum;

  @Expose()
  createdBy: UserDocument;

  @Expose()
  createdAt: Date;

  @Expose()
  updatedBy: UserDocument;

  @Expose()
  updatedAt: Date;
}
