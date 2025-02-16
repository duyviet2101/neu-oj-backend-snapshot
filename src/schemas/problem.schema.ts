import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import slugify from 'slugify';

export type ProblemDocument = HydratedDocument<Problem>;

@Schema()
export class Problem {
  @Prop({
    isRequired: true,
    index: true,
    trim: true,
  })
  name: string;

  @Prop({
    isRequired: true,
    index: true,
  })
  problemStatement: string;

  @Prop({
    isRequired: true,
  })
  inputFormat: string;

  @Prop({
    isRequired: true,
  })
  outputFormat: string;

  @Prop({
    isRequired: true,
  })
  constraints: string;

  @Prop({
    default: '',
  })
  note: string;

  @Prop({
    type: [{ _id: false, label: String, value: String }],
    default: [],
  })
  tags: { label: string; value: string }[];

  @Prop({
    default: 0,
  })
  'ACPercent': number;

  @Prop({
    default: 0,
  })
  'ACCount': number;

  @Prop({
    unique: true,
  })
  slug: string;
}

export const ProblemSchema = SchemaFactory.createForClass(Problem);

ProblemSchema.pre<ProblemDocument>('save', function (next) {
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
