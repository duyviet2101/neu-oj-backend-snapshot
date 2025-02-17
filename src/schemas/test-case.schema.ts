import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Problem } from '@/schemas/problem.schema';
import { HydratedDocument, Schema as MongooseSchema } from 'mongoose';

export type TestCaseDocument = HydratedDocument<TestCase>;

@Schema({ timestamps: true })
export class TestCase {
  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'Problem',
    required: true,
  })
  problem: Problem;

  @Prop({
    required: true,
  })
  input: string;

  @Prop({
    required: true,
  })
  output: string;

  @Prop({
    required: true,
  })
  explanation: string;

  @Prop({
    required: true,
  })
  isSample: boolean;

  @Prop({
    default: 0,
  })
  weight: number;

  @Prop()
  tags: string;
}

export const TestCaseSchema = SchemaFactory.createForClass(TestCase);
