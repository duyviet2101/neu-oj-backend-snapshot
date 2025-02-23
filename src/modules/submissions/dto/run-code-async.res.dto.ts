import { Exclude, Expose } from 'class-transformer';

@Exclude()
export class RunCodeAsyncResDto {
  @Expose()
  token: string;
}
