import { Types } from 'mongoose';

export function ensureObjectId(id: string | Types.ObjectId): Types.ObjectId {
  if (!id) return null;
  if (typeof id === 'string' && !Types.ObjectId.isValid(id)) return null;
  return typeof id === 'string' ? new Types.ObjectId(id) : id;
}
