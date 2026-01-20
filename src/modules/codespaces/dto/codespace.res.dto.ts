import { Exclude, Expose, Type } from 'class-transformer';
import { UserResDto } from '@/modules/users/dto/user.res.dto';
import {
  RoleShareCodespaceEnum,
  StatusCodespaceEnum,
} from '@/constants/entity.enum.constant';
import { AnswerResDto } from '@/modules/submissions/dto/submission.res.dto';

class CollaboratorResDto {
  @Expose()
  @Type(() => UserResDto)
  user: UserResDto;

  @Expose()
  role: RoleShareCodespaceEnum;

  @Expose()
  addedAt: Date;
}

@Exclude()
export class CodespaceResDto {
  @Expose()
  _id: string;

  @Expose()
  title: string;

  @Expose()
  language: { id: number; name: string };

  @Expose()
  isMultipleFiles: boolean;

  @Expose()
  content: AnswerResDto;

  @Expose()
  status: StatusCodespaceEnum;

  @Expose()
  @Type(() => CollaboratorResDto)
  collaborators: CollaboratorResDto[];

  @Expose()
  password?: string;

  @Expose()
  expiresAt?: Date;

  @Expose()
  viewCount: number;

  @Expose()
  @Type(() => UserResDto)
  lastEditedBy?: UserResDto;

  @Expose()
  @Type(() => UserResDto)
  createdBy?: UserResDto;

  @Expose()
  createdAt: Date;

  @Expose()
  updatedAt: Date;
}
