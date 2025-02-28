import { IsEnum, IsMongoId, IsString } from 'class-validator';
import { RoleShareContestEnum } from '@/constants/entity.enum.constant';

export class AddModSharedReqDto {
  @IsString()
  @IsMongoId()
  readonly userId: string;

  @IsString()
  @IsEnum(RoleShareContestEnum)
  readonly role: RoleShareContestEnum;
}
