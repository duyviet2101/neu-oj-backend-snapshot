import { IsEnum, IsMongoId, IsString } from 'class-validator';

export enum RemoveExamineeTypeEnum {
  CLEAR_SIGNUP = 'clear_signup',
  REMOVE_USER = 'remove_user',
}

export class RemoveExamineeReqDto {
  @IsString()
  @IsMongoId()
  examineeId: string;

  @IsEnum(RemoveExamineeTypeEnum)
  type: RemoveExamineeTypeEnum;
}
