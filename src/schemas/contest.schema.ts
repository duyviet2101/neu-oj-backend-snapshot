import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema } from 'mongoose';
import { User, UserDocument } from '@/schemas/user.schema';
import {
  RoleShareContestEnum,
  StatusContestEnum,
} from '@/constants/entity.enum.constant';
import { Problem, ProblemDocument } from '@/schemas/problem.schema';
import slugify from 'slugify';

type SharedWith = {
  user: UserDocument;
  role: RoleShareContestEnum;
};

type ProblemField = {
  index?: number;
  problem: ProblemDocument;
  maxScore: number;
};

type SignUp = {
  user: UserDocument;
  signUpTime: Date;
  isLeaved?: boolean;
};

export type ContestDocument = HydratedDocument<Contest>;

@Schema({ timestamps: true })
export class Contest {
  @Prop({
    type: String,
    required: true,
    index: true,
  })
  name: string;

  @Prop({
    type: String,
  })
  description: string;

  @Prop({
    type: Date,
  })
  startTime: Date;

  @Prop({
    type: Date,
  })
  endTime: Date;

  @Prop({
    type: Number,
  })
  duration: number;

  @Prop({
    type: String,
    required: true,
    default: 'slug',
  })
  slug: string;

  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: User.name,
    required: true,
    autopopulate: true,
  })
  createdBy: UserDocument;

  @Prop({
    type: String,
    enum: StatusContestEnum,
    default: StatusContestEnum.DRAFT,
  })
  status: StatusContestEnum;

  @Prop({
    type: String,
    required: false,
  })
  password?: string;

  @Prop({
    type: [
      {
        user: {
          type: MongooseSchema.Types.ObjectId,
          ref: User.name,
          required: true,
          autopopulate: true,
        },
        role: { type: String, enum: RoleShareContestEnum, required: true },
        _id: false,
      },
    ],
  })
  sharedWith: SharedWith[];

  @Prop({
    type: [
      {
        index: {
          type: Number,
          required: true,
          default: 0,
        },
        problem: {
          type: MongooseSchema.Types.ObjectId,
          ref: Problem.name,
          required: true,
          autopopulate: true,
        },
        maxScore: {
          type: Number,
          required: true,
          default: 100,
        },
        _id: false,
      },
    ],
    required: true,
  })
  problems: ProblemField[];

  @Prop({
    type: Boolean,
    default: false,
  })
  canReview: boolean;

  @Prop({
    type: Boolean,
    default: false,
  })
  monitoring: boolean;

  @Prop({
    type: [
      {
        user: {
          type: MongooseSchema.Types.ObjectId,
          ref: User.name,
          required: true,
          autopopulate: true,
        },
        signUpTime: {
          type: Date,
          required: true,
        },
        isLeaved: {
          type: Boolean,
          default: false,
        },
        _id: false,
      },
    ],
  })
  signUps: SignUp[];

  @Prop({
    type: MongooseSchema.Types.ObjectId,
    autopopulate: true,
  })
  updatedBy: UserDocument;
}

export const ContestSchema = SchemaFactory.createForClass(Contest);

ContestSchema.index({
  name: 'text',
});

ContestSchema.pre('save', function (next) {
  console.log(this.isModified('name'));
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

const sortProblems = function (doc) {
  if (doc && doc.problems && Array.isArray(doc.problems)) {
    doc.problems = doc.problems
      .filter((problem) => problem !== null && problem.problem !== null)
      .sort((a, b) => (a.index || 0) - (b.index || 0));
  }
};

ContestSchema.post('find', function (docs) {
  if (Array.isArray(docs)) {
    docs.forEach(sortProblems);
  }
});

ContestSchema.post('findOne', function (doc) {
  sortProblems(doc);
});

ContestSchema.post('findOneAndUpdate', function (doc) {
  sortProblems(doc);
});

ContestSchema.post('save', function (doc) {
  sortProblems(doc);
});
