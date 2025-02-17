import { Exclude, Expose } from 'class-transformer';
import { Tag } from '@/schemas/tag.schema';

@Exclude()
export class ProblemResDto {
  @Expose()
  name: string;

  @Expose()
  problemStatement: string;

  @Expose()
  inputFormat: string;

  @Expose()
  outputFormat: string;

  @Expose()
  constraints: string;

  @Expose()
  note: string;

  @Expose()
  tags: Tag[];
}
