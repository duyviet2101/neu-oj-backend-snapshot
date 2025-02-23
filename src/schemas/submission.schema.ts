import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema } from 'mongoose';
import { Problem, ProblemDocument } from '@/schemas/problem.schema';
import { Contest, ContestDocument } from '@/schemas/contest.schema';
import { User, UserDocument } from '@/schemas/user.schema';
import { TestCase } from '@/schemas/test-case.schema';
import {
  ReasonTestCaseSubmissionEnum,
  StatusSubmissionEnum,
  StatusTestCaseSubmissionEnum,
} from '@/constants/entity.enum.constant';

export type SubmissionDocument = HydratedDocument<Submission>;

type TestCaseItem = {
  testCase: TestCase;
  status: StatusTestCaseSubmissionEnum;
  reason: ReasonTestCaseSubmissionEnum;
  token: string;
};

@Schema({ timestamps: true })
export class Submission {
  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: Problem.name,
    required: true,
  })
  problem: ProblemDocument;

  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: Contest.name,
    required: true,
  })
  contest: ContestDocument;

  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: User.name,
    required: true,
  })
  user: UserDocument;

  @Prop({
    type: {
      id: Number,
      name: String,
      _id: false,
    },
    required: true,
  })
  language: { id: number; name: string };

  @Prop({
    type: String,
    required: true,
  })
  code: string;

  @Prop({
    type: [
      {
        testCase: { type: MongooseSchema.Types.ObjectId, ref: TestCase.name },
        status: {
          type: String,
          enum: StatusTestCaseSubmissionEnum,
          default: StatusTestCaseSubmissionEnum.PENDING,
        },
        reason: { type: Number, enum: ReasonTestCaseSubmissionEnum },
        token: { type: String, required: true },
        _id: false,
      },
    ],
    required: true,
    default: [],
  })
  testCases: TestCaseItem[];

  @Prop({
    type: Boolean,
    default: false,
  })
  isTest: boolean;

  @Prop({
    type: String,
    default: StatusSubmissionEnum.IN_QUEUE,
    enum: StatusSubmissionEnum,
  })
  status: StatusSubmissionEnum;
}

export const SubmissionSchema = SchemaFactory.createForClass(Submission);
