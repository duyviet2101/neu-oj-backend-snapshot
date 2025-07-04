import { PageOptionsDto } from '@/common/dto/offset-pagination/page-options.dto';
import { IsOptional, IsEnum, IsBoolean } from 'class-validator';
import { Transform } from 'class-transformer';
import {
  ReportCategoryEnum,
  ReportPriorityEnum,
  ReportStatusEnum,
} from '@/constants/entity.enum.constant';

export class ListReportsReqDto extends PageOptionsDto {
  @IsOptional()
  @IsEnum(ReportStatusEnum)
  status?: ReportStatusEnum;

  @IsOptional()
  @IsEnum(ReportCategoryEnum)
  category?: ReportCategoryEnum;

  @IsOptional()
  @IsEnum(ReportPriorityEnum)
  priority?: ReportPriorityEnum;

  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => {
    if (typeof value === 'string') {
      return value.toLowerCase() === 'true';
    }
    return value;
  })
  anonymousReport?: boolean;

  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => {
    if (typeof value === 'string') {
      return value.toLowerCase() === 'true';
    }
    return value;
  })
  myReports?: boolean;
}
