import { Type } from 'class-transformer';
import { IsJWT } from 'class-validator';

export class RefreshReqDto {
  @Type(() => String)
  @IsJWT()
  refreshToken!: string;
}
