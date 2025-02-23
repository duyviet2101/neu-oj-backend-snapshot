import { Exclude, Expose, Type } from 'class-transformer';
import { UserResDto } from '@/modules/users/dto/user.res.dto';
import { ValidateNested } from 'class-validator';

@Exclude()
export class TestCaseResDto {
  @Expose()
  _id: string;

  @Expose()
  problemId: string;

  @Expose()
  input: string;

  @Expose()
  output: string;

  @Expose()
  explanation: string;

  @Expose()
  isSample: boolean;

  @Expose()
  weight: number;

  @Expose()
  tag: string;

  @Expose()
  @Type(() => UserResDto)
  @ValidateNested()
  createdBy: UserResDto;

  @Expose()
  @Type(() => UserResDto)
  @ValidateNested()
  updatedBy: UserResDto;

  @Expose()
  createdAt: Date;

  @Expose()
  updatedAt: Date;

  @Expose()
  index: number;
}
