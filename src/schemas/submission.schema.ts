import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema } from 'mongoose';
import {
  FileMap,
  FileNode,
  Problem,
  ProblemDocument,
} from '@/schemas/problem.schema';
import { Contest, ContestDocument } from '@/schemas/contest.schema';
import { User, UserDocument } from '@/schemas/user.schema';
import { TestCase } from '@/schemas/test-case.schema';
import {
  StatusSubmissionEnum,
  StatusTestCaseSubmissionEnum,
  TypeTestCaseSubmission,
} from '@/constants/entity.enum.constant';

export type SubmissionDocument = HydratedDocument<Submission>;

type TestCaseItem = {
  testCase: TestCase;
  status: StatusTestCaseSubmissionEnum;
  token: string;
  time?: string;
  memory?: number;
  type: TypeTestCaseSubmission;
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
    // required: true,
  })
  code: string;

  @Prop({
    type: Boolean,
    required: true,
  })
  isMultipleFiles: boolean;

  @Prop({
    type: {
      structure: {
        id: { type: String, required: true },
        name: { type: String, required: true },
        type: { type: String, enum: ['file', 'folder'], required: true },
        children: { type: MongooseSchema.Types.Mixed },
      },
      files: { type: MongooseSchema.Types.Mixed },
      filesDetail: [
        {
          fileName: { type: String, required: true },
          languageId: { type: Number, required: true },
          languageName: { type: String, required: true },
        },
      ],
      languageId: { type: Number, required: false },
      _id: false,
    },
    required: false,
  })
  answer: {
    structure: FileNode;
    files: FileMap;
    filesDetail?: {
      fileName: string;
      languageId: number;
      languageName: string;
    }[];
  };

  @Prop({
    type: [
      {
        testCase: { type: MongooseSchema.Types.ObjectId, ref: TestCase.name },
        status: {
          type: Number,
          enum: StatusTestCaseSubmissionEnum,
          default: StatusTestCaseSubmissionEnum.InQueue,
        },
        token: { type: String, required: true },
        time: { type: String, required: false },
        memory: { type: Number, required: false },
        isDefault: { type: Boolean, required: false },
        type: {
          type: String,
          enum: TypeTestCaseSubmission,
          default: TypeTestCaseSubmission.DEFINED,
        },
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
    type: Number,
    default: StatusSubmissionEnum.InQueue,
    enum: StatusSubmissionEnum,
  })
  status: StatusSubmissionEnum;
}

export const SubmissionSchema = SchemaFactory.createForClass(Submission);
