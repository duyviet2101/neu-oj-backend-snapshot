import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { User, UserDocument } from '@/schemas/user.schema';
import { HydratedDocument, Schema as MongooseSchema } from 'mongoose';
import { Contest } from '@/schemas/contest.schema';
import { Problem } from '@/schemas/problem.schema';
import { ActionTypeEnum } from '@/constants/entity.enum.constant';

export type ActionLogDocument = HydratedDocument<ActionLog>;

@Schema({ timestamps: true })
export class ActionLog {
  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: User.name,
  })
  user: UserDocument;

  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: Contest.name,
  })
  contest: MongooseSchema.Types.ObjectId;

  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: Problem.name,
    required: false,
  })
  problem: MongooseSchema.Types.ObjectId;

  @Prop({
    type: String,
    enum: ActionTypeEnum,
    required: true,
  })
  type: ActionTypeEnum;
}

export const ActionLogSchema = SchemaFactory.createForClass(ActionLog);
