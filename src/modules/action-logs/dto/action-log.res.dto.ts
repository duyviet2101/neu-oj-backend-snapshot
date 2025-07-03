import { Exclude, Expose, Type } from 'class-transformer';

class UserInfo {
  @Expose()
  _id: string;

  @Expose()
  name: string;

  @Expose()
  email: string;
}

class ContestInfo {
  @Expose()
  _id: string;

  @Expose()
  name: string;

  @Expose()
  slug: string;
}

class ProblemInfo {
  @Expose()
  _id: string;

  @Expose()
  name: string;

  @Expose()
  slug: string;
}

@Exclude()
export class ActionLogResDto {
  @Expose()
  _id: string;

  @Expose()
  @Type(() => ContestInfo)
  contest: ContestInfo;

  @Expose()
  @Type(() => ProblemInfo)
  problem: ProblemInfo | null;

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
