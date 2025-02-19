import { IsNumber, IsString } from 'class-validator';
import { Type } from 'class-transformer';

export class RefreshResDto {
  @IsString()
  accessToken!: string;

  @IsString()
  refreshToken!: string;

  @Type(() => Number)
  @IsNumber()
  tokenExpires!: number;
}
