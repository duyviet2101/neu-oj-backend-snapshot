import { CreateContestReqDto } from '@/modules/contests/dto/create-contest.req.dto';
import { PartialType } from '@nestjs/mapped-types';
import { IsEnum, IsString } from 'class-validator';
import { StatusContestEnum } from '@/constants/entity.enum.constant';

export class UpdateContestReqDto extends PartialType(CreateContestReqDto) {
  @IsEnum(StatusContestEnum)
  @IsString()
  status: StatusContestEnum;
}
