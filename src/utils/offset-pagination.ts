import { FilterQuery, HydratedDocument, Model } from 'mongoose';
import { PageOptionsDto } from '@/common/dto/offset-pagination/page-options.dto';
import { OffsetPaginationDto } from '@/common/dto/offset-pagination/offset-pagination.dto';

export async function paginate<T>(
  model: Model<T>,
  pageOptionsDto: PageOptionsDto,
  filter: FilterQuery<T> = {},
  options?: Partial<{
    skipCount: boolean;
    takeAll: boolean;
    populate?: string;
    projection?: any;
  }>,
): Promise<[HydratedDocument<T>[], OffsetPaginationDto]> {
  const builder = model.find(filter);
  if (!options?.takeAll) {
    builder.skip(pageOptionsDto.offset).limit(pageOptionsDto.limit);
  }
  if (options?.populate) {
    builder.populate(options.populate);
  }
  if (options?.projection) {
    builder.select(options.projection);
  }

  const entities: HydratedDocument<T>[] = await builder.exec();

  let count = -1;

  if (!options?.skipCount) {
    count = await model.countDocuments(filter);
  }

  const metaDto = new OffsetPaginationDto(count, pageOptionsDto);

  return [entities, metaDto];
}
