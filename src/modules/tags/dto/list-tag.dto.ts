import { PageOptionsDto } from '@/common/dto/offset-pagination/page-options.dto';
import { IsBoolean } from 'class-validator';
import { Transform } from 'class-transformer';

export class ListTagDto extends PageOptionsDto {
  @IsBoolean()
  @Transform(({ value }) => {
    if (typeof value === 'string') {
      return value.toLowerCase() === 'true';
    }
    return value;
  })
  mine?: boolean = false;

  @IsBoolean()
  @Transform(({ value }) => {
    if (typeof value === 'string') {
      return value.toLowerCase() === 'true';
    }
    return value;
  })
  count?: boolean = false;
}
