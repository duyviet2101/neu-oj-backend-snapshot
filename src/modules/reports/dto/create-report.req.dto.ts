import {
  IsString,
  IsNotEmpty,
  MinLength,
  MaxLength,
  IsOptional,
  IsEnum,
  IsEmail,
  IsBoolean,
  IsArray,
  ValidateIf,
} from 'class-validator';
import {
  ReportCategoryEnum,
  ReportPriorityEnum,
} from '@/constants/entity.enum.constant';

export class CreateReportReqDto {
  @IsString()
  @IsNotEmpty({ message: 'Vui lòng chọn loại lỗi' })
  @IsEnum(ReportCategoryEnum)
  readonly category: ReportCategoryEnum;

  @IsString()
  @IsNotEmpty({ message: 'Tiêu đề không được để trống' })
  @MinLength(5, { message: 'Tiêu đề phải có ít nhất 5 ký tự' })
  @MaxLength(100, { message: 'Tiêu đề không được quá 100 ký tự' })
  readonly title: string;

  @IsString()
  @IsNotEmpty({ message: 'Mô tả không được để trống' })
  @MinLength(20, { message: 'Mô tả phải có ít nhất 20 ký tự' })
  @MaxLength(2000, { message: 'Mô tả không được quá 2000 ký tự' })
  readonly description: string;

  @IsString()
  @IsOptional()
  readonly stepsToReproduce?: string;

  @IsString()
  @IsOptional()
  readonly expectedBehavior?: string;

  @IsString()
  @IsOptional()
  readonly actualBehavior?: string;

  @IsString()
  @IsOptional()
  readonly browserInfo?: string;

  @IsString()
  @IsOptional()
  readonly deviceInfo?: string;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  readonly attachments?: string[];

  @IsEnum(ReportPriorityEnum)
  @IsOptional()
  readonly priority?: ReportPriorityEnum = ReportPriorityEnum.MEDIUM;

  @ValidateIf((o) => o.email && o.email.trim() !== '')
  @IsString()
  @IsEmail({}, { message: 'Email không hợp lệ' })
  @IsOptional()
  readonly email?: string;

  @IsBoolean()
  @IsOptional()
  readonly anonymousReport?: boolean = false;
}
