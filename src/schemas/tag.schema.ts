import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema } from 'mongoose';
import slugify from 'slugify';
import { User, UserDocument } from '@/schemas/user.schema';

export type TagDocument = HydratedDocument<Tag>;

@Schema({ timestamps: true })
export class Tag {
  @Prop({
    required: true,
    unique: true,
    index: true,
    trim: true,
    type: String,
  })
  name: string;

  @Prop({
    required: true,
    unique: true,
    default: 'slug',
    type: String,
  })
  slug: string;

  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: User.name,
    required: true,
    autopopulate: true,
  })
  createdBy: UserDocument;
}

export const TagSchema = SchemaFactory.createForClass(Tag);

TagSchema.index({ name: 'text' });

TagSchema.pre<TagDocument>('save', function (next) {
  if (this.isModified('name')) {
    this.slug = slugify(`${this.name} ${this._id}`, {
      lower: true,
      strict: true,
      locale: 'vi',
      trim: true,
    });

    this.name = this.name
      .toLowerCase()
      .replace(/(^|\s)\S/g, (char) => char.toUpperCase());
  }
  next();
});
