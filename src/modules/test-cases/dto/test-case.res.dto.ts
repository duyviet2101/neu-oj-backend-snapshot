import { Exclude, Expose } from 'class-transformer';
import { UserDocument } from '@/schemas/user.schema';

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
  createdBy: UserDocument;

  @Expose()
  updatedBy: UserDocument;

  @Expose()
  createdAt: Date;

  @Expose()
  updatedAt: Date;

  @Expose()
  index: number;
}
