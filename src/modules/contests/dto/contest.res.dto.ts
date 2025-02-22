import { Exclude, Expose, Type } from 'class-transformer';
import { UserResDto } from '@/modules/users/dto/user.res.dto';

export class SignUp {
  @Expose()
  @Type(() => UserResDto)
  user: UserResDto;

  @Expose()
  signUpTime: Date;
}

@Exclude()
export class ContestResDto {
  @Expose()
  _id: string;

  @Expose()
  name: string;

  @Expose()
  description: string;

  @Expose()
  startTime: Date;

  @Expose()
  endTime: Date;

  @Expose()
  duration: number;

  @Expose()
  slug: string;

  @Expose()
  @Type(() => UserResDto)
  createdBy: UserResDto;

  @Expose()
  @Type(() => UserResDto)
  updatedBy: UserResDto;

  @Expose()
  status: string;

  @Expose()
  @Type(() => SignUp)
  signUps: SignUp[];
}
