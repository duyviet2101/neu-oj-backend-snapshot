import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import slugify from 'slugify';

export type TagDocument = HydratedDocument<Tag>;

@Schema()
export class Tag {
  @Prop({
    required: true,
    index: true,
    trim: true,
  })
  name: string;

  @Prop({
    required: true,
    default: '',
  })
  slug: string;
}

export const TagSchema = SchemaFactory.createForClass(Tag);

TagSchema.pre<TagDocument>('save', function (next) {
  if (this.isModified('name')) {
    this.slug = slugify(`${this.name} ${this._id}`, {
      lower: true,
      strict: true,
      locale: 'vi',
      trim: true,
    });
  }
  next();
});
