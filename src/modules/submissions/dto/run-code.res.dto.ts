import { Exclude, Expose } from 'class-transformer';

@Exclude()
export class RunCodeResDto {
  @Expose()
  token: string;
}
