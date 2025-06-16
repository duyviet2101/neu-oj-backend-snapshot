import { Exclude, Expose, Type } from 'class-transformer';

class UserInfo {
  @Expose()
  _id: string;

  @Expose()
  username: string;

  @Expose()
  email: string;
}

@Exclude()
export class ActionLogResDto {
  @Expose()
  _id: string;

  @Expose()
  contestId: string;

  @Expose()
  problemId: string;

  @Expose()
  type: string;

  @Expose()
  @Type(() => UserInfo)
  user: UserInfo;

  @Expose()
  createdAt: Date;

  @Expose()
  updatedAt: Date;
}
