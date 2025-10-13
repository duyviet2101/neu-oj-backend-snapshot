import { PageOptionsDto } from '@/common/dto/offset-pagination/page-options.dto';
import { IsBoolean, IsEnum, IsOptional } from 'class-validator';
import { Transform } from 'class-transformer';

export class ListContestReqDto extends PageOptionsDto {
  @IsBoolean()
  @IsOptional()
  @Transform(({ value }) => {
    if (typeof value === 'string') {
      return value.toLowerCase() === 'true';
    }
    return value;
  })
  published?: boolean;

  @IsOptional()
  @IsEnum(['ended', 'ongoing'])
  status?: 'ended' | 'ongoing';
}
