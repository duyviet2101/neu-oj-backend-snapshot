import { IsEnum, IsMongoId, IsString } from 'class-validator';
import { ActionTypeEnum } from '@/constants/entity.enum.constant';

export class AddLogReqDto {
  @IsString()
  @IsMongoId()
  readonly contestId: string;

  @IsString()
  @IsMongoId()
  readonly problemId: string;

  @IsString()
  @IsEnum(ActionTypeEnum)
  readonly type: ActionTypeEnum;
}
