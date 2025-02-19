import { Exclude, Expose } from 'class-transformer';
import { IsNumber, IsString } from 'class-validator';

@Exclude()
export class LoginResDto {
  @Expose()
  @IsString()
  userId!: string;

  @Expose()
  @IsString()
  accessToken!: string;

  @Expose()
  @IsString()
  refreshToken!: string;

  @Expose()
  @IsNumber()
  tokenExpires!: number;
}
