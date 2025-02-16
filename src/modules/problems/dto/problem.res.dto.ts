import { Exclude, Expose } from 'class-transformer';
import { TagDto } from '@/modules/problems/dto/tag.dto';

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
  tags: TagDto[];
}
