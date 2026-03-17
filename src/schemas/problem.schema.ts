import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema } from 'mongoose';
import slugify from 'slugify';
import { Tag } from '@/schemas/tag.schema';
import {
  LanguageEnum,
  ProblemDifficultyEnum,
  RoleShareProblemEnum,
  StatusProblemEnum,
} from '@/constants/entity.enum.constant';
import { User, UserDocument } from '@/schemas/user.schema';
import { TestCase } from '@/schemas/test-case.schema';
import { ValidationException } from '@/exceptions/validation.exception';
import { ErrorCode } from '@/constants/error-code.constant';

type SharedWith = {
  user: UserDocument;
  role: RoleShareProblemEnum;
};

export type FileMap = {
  [path: string]: string;
};

export type FileNode = {
  id: string;
  name: string;
  type: 'file' | 'folder';
  children?: FileNode[];
};

export type LanguageConfig = {
  id: number;
  template?: {
    structure: FileNode;
    files: FileMap;
  };
  answer?: {
    structure: FileNode;
    files: FileMap;
  };
};

export type ProblemDocument = HydratedDocument<Problem>;

export type AIGenerationHistory = {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
};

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
    required: false,
  })
  inputFormat: string;

  @Prop({
    required: false,
  })
  outputFormat: string;

  @Prop({
    type: String,
    required: false,
  })
  constraints: string;

  @Prop({
    type: {
      status: { type: Boolean, required: true, default: false },
      languages: [{ type: String, required: true }],
      _id: false,
    },
    required: false,
  })
  multipleFiles: { status: boolean; languages: LanguageEnum[] };

  @Prop({
    type: [
      {
        id: { type: Number, required: true },
        template: {
          type: {
            structure: {
              id: { type: String, required: true },
              name: { type: String, required: true },
              type: { type: String, enum: ['file', 'folder'], required: true },
              children: { type: MongooseSchema.Types.Mixed },
            },
            files: { type: MongooseSchema.Types.Mixed },
            _id: false,
          },
          required: false,
        },
        answer: {
          type: {
            structure: {
              id: { type: String, required: true },
              name: { type: String, required: true },
              type: { type: String, enum: ['file', 'folder'], required: true },
              children: { type: MongooseSchema.Types.Mixed },
            },
            files: { type: MongooseSchema.Types.Mixed },
            _id: false,
          },
          required: false,
        },
        _id: false,
      },
    ],
    required: true,
  })
  languages: LanguageConfig[];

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
    type: String,
    enum: ProblemDifficultyEnum,
    required: true,
    default: ProblemDifficultyEnum.EASY,
  })
  difficulty: ProblemDifficultyEnum;

  @Prop({
    default: 0,
  })
  'ACPercent': number;

  @Prop({
    default: 0,
  })
  'ACCount': number;

  @Prop({
    default: 0,
  })
  totalSubmissions: number;

  @Prop({
    index: true,
    required: true,
    default: 'slug',
  })
  slug: string;

  @Prop({
    type: String,
    enum: StatusProblemEnum,
    default: StatusProblemEnum.DRAFT,
    required: true,
  })
  status: StatusProblemEnum;

  @Prop({
    type: [
      {
        user: {
          type: MongooseSchema.Types.ObjectId,
          ref: User.name,
          required: true,
          autopopulate: true,
        },
        role: { type: String, enum: RoleShareProblemEnum, required: true },
        _id: false,
      },
    ],
  })
  sharedWith: SharedWith[];

  @Prop({
    type: [MongooseSchema.Types.ObjectId],
    ref: TestCase.name,
  })
  testCases: TestCase[];

  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: User.name,
    required: true,
    autopopulate: true,
  })
  createdBy: UserDocument;

  @Prop({
    type: {
      isAIGenerated: { type: Boolean, default: false },
      initialPrompt: { type: String, required: false },
      conversationHistory: [
        {
          role: { type: String, enum: ['user', 'assistant'], required: true },
          content: { type: String, required: true },
          timestamp: { type: Date, required: true },
        },
      ],
      _id: false,
    },
    required: false,
  })
  aiMetadata?: {
    isAIGenerated: boolean;
    initialPrompt?: string;
    conversationHistory?: AIGenerationHistory[];
  };

  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: User.name,
    autopopulate: true,
  })
  updatedBy: UserDocument;
}

export const ProblemSchema = SchemaFactory.createForClass(Problem);

ProblemSchema.index(
  { name: 'text', problemStatement: 'text' },
  { weights: { name: 10, problemStatement: 5 } },
);

ProblemSchema.index({
  tags: 1,
});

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

ProblemSchema.post(['deleteOne', 'findOneAndDelete'], async function (doc) {
  if (doc) {
    const TestCaseModel = this.model.db.model('TestCase');
    try {
      await TestCaseModel.deleteMany({ problem: doc._id });
    } catch (error) {
      console.error('Error deleting test cases:', error);
    }
  }
});

ProblemSchema.pre(['deleteOne', 'findOneAndDelete'], async function (next) {
  const ContestModel = this.model.db.model('Contest');
  const doc = await this.model.findOne(this.getQuery());

  try {
    const contests = await ContestModel.exists({
      'problems.problem': doc._id,
    });
    if (contests) {
      next(new ValidationException(ErrorCode.PROBLEM_USED_IN_CONTEST));
    }
    next();
  } catch (error) {
    next(error);
  }
});
