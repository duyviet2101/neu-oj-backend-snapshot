import { Exclude, Expose } from 'class-transformer';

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
}
