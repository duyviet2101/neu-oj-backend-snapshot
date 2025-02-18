import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema } from 'mongoose';
import { User } from '@/schemas/user.schema';
import {
  PrivacyContestEnum,
  RoleShareContestEnum,
} from '@/constants/entity.enum.constant';
import { Problem } from '@/schemas/problem.schema';

type SharedWith = {
  user: User;
  role: RoleShareContestEnum;
};

type ProblemField = {
  problem: Problem;
  maxScore: number;
};

type SignUp = {
  user: User;
  signUpTime: Date;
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
    required: true,
  })
  description: string;

  @Prop({
    type: Date,
    required: true,
  })
  startTime: Date;

  @Prop({
    type: Date,
    required: true,
  })
  endTime: Date;

  @Prop({
    type: Number,
    required: true,
    default: -1,
  })
  duration: number;

  @Prop({
    type: String,
    required: true,
  })
  slug: string;

  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: User.name,
    required: true,
  })
  createdBy: User;

  @Prop({
    type: String,
    enum: PrivacyContestEnum,
    default: PrivacyContestEnum.PRIVATE,
  })
  privacy: PrivacyContestEnum;

  @Prop({
    type: [
      {
        user: {
          type: MongooseSchema.Types.ObjectId,
          ref: User.name,
          required: true,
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
        problem: {
          type: MongooseSchema.Types.ObjectId,
          ref: Problem.name,
          required: true,
        },
        maxScore: {
          type: Number,
          required: true,
          default: 100,
        },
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
    type: [
      {
        user: {
          type: MongooseSchema.Types.ObjectId,
          ref: User.name,
          required: true,
        },
        signUpTime: {
          type: Date,
          required: true,
        },
        _id: false,
      },
    ],
  })
  signUps: SignUp[];
}

export const ContestSchema = SchemaFactory.createForClass(Contest);
