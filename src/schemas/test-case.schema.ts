import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { ProblemDocument } from '@/schemas/problem.schema';
import { HydratedDocument, Schema as MongooseSchema } from 'mongoose';
import { User } from '@/schemas/user.schema';

export type TestCaseDocument = HydratedDocument<TestCase>;

@Schema({ timestamps: true })
export class TestCase {
  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'Problem',
    required: true,
  })
  problem: ProblemDocument;

  @Prop({
    default: 0,
    required: true,
  })
  index: number;

  @Prop({
    required: false,
    default: '',
  })
  input: string;

  @Prop({
    required: false,
    default: '',
  })
  output: string;

  @Prop({
    required: false,
  })
  explanation: string;

  @Prop({
    default: false,
  })
  isSample: boolean;

  @Prop({
    default: 0,
  })
  weight: number;

  @Prop()
  tag: string;

  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: User.name,
    required: true,
    autopopulate: true,
  })
  createdBy: User;

  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: User.name,
    autopopulate: true,
  })
  updatedBy: User;
}

export const TestCaseSchema = SchemaFactory.createForClass(TestCase);
