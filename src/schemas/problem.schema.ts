import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema } from 'mongoose';
import slugify from 'slugify';
import { Tag } from '@/schemas/tag.schema';

export enum LanguageEnum {
  JAVA = 'java',
  PYTHON = 'python',
  C = 'c',
  CPP = 'cpp',
  R = 'r',
}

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
    type: {
      status: { type: Boolean, required: true, default: false },
      language: { type: String, required: true, enum: LanguageEnum },
    },
    isRequired: false,
  })
  multipleFiles: { status: boolean; language: LanguageEnum };

  @Prop({
    default: '',
  })
  note: string;

  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: Tag.name,
    autopopulate: true,
  })
  tags: Tag[];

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
