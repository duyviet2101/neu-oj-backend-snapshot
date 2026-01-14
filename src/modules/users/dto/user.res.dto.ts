import {
  AccountStatusEnum,
  LoginTypeEnum,
} from '@/constants/entity.enum.constant';
import { Exclude, Expose } from 'class-transformer';

@Exclude()
export class UserResDto {
  @Expose()
  _id: string;

  @Expose()
  email: string;

  @Expose()
  name: string;

  @Expose()
  avatar: string;

  @Expose()
  loginType: LoginTypeEnum;

  @Expose()
  status: AccountStatusEnum;

  @Expose()
  createdAt: Date;

  @Expose()
  updatedAt: Date;
}

export class UserWithPasswordResDto extends UserResDto {
  @Expose()
  password: string;
}
