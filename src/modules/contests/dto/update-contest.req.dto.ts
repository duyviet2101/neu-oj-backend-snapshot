import { CreateContestReqDto } from '@/modules/contests/dto/create-contest.req.dto';
import { PartialType } from '@nestjs/mapped-types';
import { IsEnum, IsString, Length, ValidateIf } from 'class-validator';
import { StatusContestEnum } from '@/constants/entity.enum.constant';

export class UpdateContestReqDto extends PartialType(CreateContestReqDto) {
  @IsEnum(StatusContestEnum)
  @IsString()
  status: StatusContestEnum;

  @ValidateIf((o) => o.status === StatusContestEnum.PUBLIC_WITH_PASSWORD)
  @IsString()
  @Length(6, 6)
  password?: string;
}
