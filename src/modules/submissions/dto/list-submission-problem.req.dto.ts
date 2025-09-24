import { IsString } from 'class-validator';
import { PageOptionsDto } from '@/common/dto/offset-pagination/page-options.dto';

export class ListSubmissionProblemReqDto extends PageOptionsDto {
  @IsString()
  slug: string;
}
