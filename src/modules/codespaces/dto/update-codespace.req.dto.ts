import { CreateCodespaceReqDto } from '@/modules/codespaces/dto/create-codespace.req.dto';
import { PartialType } from '@nestjs/mapped-types';
import {
  IsEnum,
  IsOptional,
  IsString,
  Length,
  ValidateIf,
} from 'class-validator';
import { StatusCodespaceEnum } from '@/constants/entity.enum.constant';

export class UpdateCodespaceReqDto extends PartialType(CreateCodespaceReqDto) {
  @IsOptional()
  @IsEnum(StatusCodespaceEnum)
  @IsString()
  status?: StatusCodespaceEnum;

  @ValidateIf((o) => o.status === StatusCodespaceEnum.PUBLIC_WITH_PASSWORD)
  @IsString()
  @Length(6, 6)
  password?: string;
}
