import { IsMongoId, IsString } from 'class-validator';
import { PageOptionsDto } from '@/common/dto/offset-pagination/page-options.dto';

export class ListSubmissionUserReqDto extends PageOptionsDto {
  @IsString()
  @IsMongoId()
  contestId: string;

  @IsString()
  @IsMongoId()
  problemId: string;
}
