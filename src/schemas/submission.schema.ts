import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema } from 'mongoose';
import { Problem } from '@/schemas/problem.schema';
import { Contest } from '@/schemas/contest.schema';
import { User } from '@/schemas/user.schema';
import { TestCase } from '@/schemas/test-case.schema';
import {
  ReasonTestCaseSubmissionEnum,
  StatusTestCaseSubmissionEnum,
} from '@/constants/entity.enum.constant';

export type SubmissionDocument = HydratedDocument<Submission>;

type TestCaseItem = {
  testCase: TestCase;
  status: StatusTestCaseSubmissionEnum;
  reason: ReasonTestCaseSubmissionEnum;
};

@Schema({ timestamps: true })
export class Submission {
  @Prop({
    type: String,
    required: true,
  })
  token: string;

  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: Problem.name,
    required: true,
  })
  problem: Problem;

  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: Contest.name,
    required: true,
  })
  contest: Problem;

  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: User.name,
    required: true,
  })
  user: User;

  @Prop({
    type: String,
    required: true,
  })
  code: string;

  @Prop({
    type: [
      {
        testCase: { type: MongooseSchema.Types.ObjectId, ref: TestCase.name },
        status: { type: String, enum: StatusTestCaseSubmissionEnum },
        reason: { type: Number, enum: ReasonTestCaseSubmissionEnum },
      },
    ],
    required: true,
  })
  testCases: TestCaseItem[];
}

export const SubmissionSchema = SchemaFactory.createForClass(Submission);
