import { Exclude, Expose } from 'class-transformer';

@Exclude()
export class TagResDto {
  @Expose()
  _id: string;

  @Expose()
  name: string;

  @Expose()
  slug: string;

  @Expose()
  createdAt: Date;

  @Expose()
  updatedAt: Date;
}
