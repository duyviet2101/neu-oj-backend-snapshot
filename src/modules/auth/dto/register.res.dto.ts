import { Exclude, Expose, Type } from 'class-transformer';
import { IsNumber, IsString, ValidateNested } from 'class-validator';

@Exclude()
class User {
  @Expose()
  _id: string;

  @Expose()
  name: string;

  @Expose()
  email: string;

  @Expose()
  avatar: string;

  @Expose()
  status: string;
}

@Exclude()
export class RegisterResDto {
  @Type(() => User)
  @Expose()
  @ValidateNested()
  user!: User;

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
