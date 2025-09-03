import { IsNotEmpty, IsString } from 'class-validator';

export class LoginMSReqDto {
  @IsString()
  @IsNotEmpty()
  token!: string;
}
