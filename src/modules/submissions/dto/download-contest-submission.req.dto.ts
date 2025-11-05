import { IsString } from 'class-validator';

export class DownloadContestSubmissionReqDto {
  @IsString()
  contestSlug: string;
}
