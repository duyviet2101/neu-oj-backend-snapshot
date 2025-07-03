import { BadRequestException } from '@nestjs/common';
import { ensureObjectId } from '@/helpers/ensureObjectId';

export default function convertSlugToId(slug: string | undefined): string {
  try {
    if (!slug) {
      return '';
    }
    const id = slug.split('-').pop();

    if (!id) throw new Error();

    if (!ensureObjectId(id)) throw new Error();

    return id;
  } catch {
    throw new BadRequestException('Invalid slug');
  }
}
