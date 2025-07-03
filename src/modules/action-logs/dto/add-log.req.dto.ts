import { IsEnum, IsOptional, IsString } from 'class-validator';
import { ActionTypeEnum } from '@/constants/entity.enum.constant';

export class AddLogReqDto {
  @IsString()
  readonly contestSlug: string;

  @IsString()
  @IsOptional()
  readonly problemSlug?: string;

  @IsString()
  @IsEnum(ActionTypeEnum)
  readonly type: ActionTypeEnum;
}
