import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema } from 'mongoose';
import slugify from 'slugify';
import { Tag } from '@/schemas/tag.schema';
import {
  LanguageEnum,
  PrivacyProblemEnum,
  RoleShareProblemEnum,
  StatusProblemEnum,
} from '@/constants/entity.enum.constant';
import { User } from '@/schemas/user.schema';
// import { TestCase } from '@/schemas/test-case.schema';

type SharedWith = {
  user: User;
  role: RoleShareProblemEnum;
};

export type ProblemDocument = HydratedDocument<Problem>;

@Schema({ timestamps: true })
export class Problem {
  @Prop({
    required: true,
    index: true,
    trim: true,
  })
  name: string;

  @Prop({
    required: true,
    index: true,
  })
  problemStatement: string;

  @Prop({
    required: true,
  })
  inputFormat: string;

  @Prop({
    required: true,
  })
  outputFormat: string;

  @Prop({
    type: String,
    required: true,
  })
  constraints: string;

  @Prop({
    type: {
      status: { type: Boolean, required: true, default: false },
      language: { type: String, required: true, enum: LanguageEnum },
      _id: false,
    },
    required: false,
  })
  multipleFiles: { status: boolean; language: LanguageEnum };

  @Prop({
    default: '',
  })
  note: string;

  @Prop({
    type: [MongooseSchema.Types.ObjectId],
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
    required: true,
  })
  slug: string;

  @Prop({
    type: String,
    enum: PrivacyProblemEnum,
    default: PrivacyProblemEnum.PRIVATE,
    required: true,
  })
  privacy: PrivacyProblemEnum;

  // @Prop({
  //   type: [
  //     {
  //       user: {
  //         type: MongooseSchema.Types.ObjectId,
  //         ref: User.name,
  //         required: true,
  //       },
  //       role: { type: String, enum: RoleShareProblemEnum, required: true },
  //       _id: false,
  //     },
  //   ],
  // })
  // sharedWith: SharedWith[];

  // @Prop({
  //   type: [MongooseSchema.Types.ObjectId],
  //   ref: TestCase.name,
  // })
  // testCases: TestCase[];

  @Prop({
    required: true,
  })
  languages: string[];

  @Prop({
    type: String,
    enum: StatusProblemEnum,
    default: StatusProblemEnum.DRAFT,
    required: true,
  })
  status: StatusProblemEnum;

  // @Prop({
  //   type: MongooseSchema.Types.ObjectId,
  //   ref: User.name,
  //   required: true,
  // })
  // createdBy: User;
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
