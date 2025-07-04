import { Exclude, Expose, Type } from 'class-transformer';
import { ValidateNested } from 'class-validator';
import { UserResDto } from '@/modules/users/dto/user.res.dto';
import {
  ReportCategoryEnum,
  ReportPriorityEnum,
  ReportStatusEnum,
} from '@/constants/entity.enum.constant';

@Exclude()
export class ReportResDto {
  @Expose()
  _id: string;

  @Expose()
  category: ReportCategoryEnum;

  @Expose()
  title: string;

  @Expose()
  description: string;

  @Expose()
  stepsToReproduce?: string;

  @Expose()
  expectedBehavior?: string;

  @Expose()
  actualBehavior?: string;

  @Expose()
  browserInfo?: string;

  @Expose()
  deviceInfo?: string;

  @Expose()
  attachments?: string[];

  @Expose()
  priority: ReportPriorityEnum;

  @Expose()
  status: ReportStatusEnum;

  @Expose()
  email?: string;

  @Expose()
  anonymousReport: boolean;

  @Expose()
  @Type(() => UserResDto)
  @ValidateNested()
  reportedBy?: UserResDto;

  @Expose()
  @Type(() => UserResDto)
  @ValidateNested()
  assignedTo?: UserResDto;

  @Expose()
  adminNotes?: string;

  @Expose()
  resolutionNotes?: string;

  @Expose()
  resolvedAt?: Date;

  @Expose()
  createdAt: Date;

  @Expose()
  updatedAt: Date;
}
