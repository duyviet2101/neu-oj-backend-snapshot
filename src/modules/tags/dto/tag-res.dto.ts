import { Exclude, Expose, Type } from 'class-transformer';
import { UserResDto } from '@/modules/users/dto/user.res.dto';
import { ValidateNested } from 'class-validator';

@Exclude()
export class TagResDto {
  @Expose()
  _id: string;

  @Expose()
  name: string;

  @Expose()
  slug: string;

  @Expose()
  count?: number;

  @Expose()
  solvedCount?: number;

  @Expose()
  @Type(() => UserResDto)
  @ValidateNested()
  createdBy: UserResDto;

  @Expose()
  createdAt: Date;

  @Expose()
  updatedAt: Date;
}
