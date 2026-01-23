import { ExamineeAccessModeEnum } from '@/constants/entity.enum.constant';
import { IsArray, IsEnum, IsOptional, IsString } from 'class-validator';

export class SaveExamineeSettingReqDto {
  @IsEnum(ExamineeAccessModeEnum)
  @IsOptional()
  mode?: ExamineeAccessModeEnum;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  allowedUsers?: string[];
}
