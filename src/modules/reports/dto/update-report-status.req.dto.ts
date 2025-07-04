import { IsString, IsOptional, IsEnum } from 'class-validator';
import { ReportStatusEnum } from '@/constants/entity.enum.constant';

export class UpdateReportStatusReqDto {
  @IsEnum(ReportStatusEnum)
  readonly status: ReportStatusEnum;

  @IsString()
  @IsOptional()
  readonly adminNotes?: string;

  @IsString()
  @IsOptional()
  readonly resolutionNotes?: string;
}
