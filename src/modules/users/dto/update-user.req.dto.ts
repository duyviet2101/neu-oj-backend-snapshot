import { PartialType } from '@nestjs/swagger';
import { CreateUserReqDto } from './create-user.req.dto';
import { IsEnum, IsOptional, IsString } from 'class-validator';
import { AccountStatusEnum } from '@/constants/entity.enum.constant';

export class UpdateUserReqDto extends PartialType(CreateUserReqDto) {
  @IsString()
  @IsOptional()
  avatar?: string;

  @IsEnum(AccountStatusEnum)
  @IsOptional()
  status?: AccountStatusEnum;
}
