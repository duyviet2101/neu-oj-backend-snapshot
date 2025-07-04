import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema } from 'mongoose';
import { User, UserDocument } from '@/schemas/user.schema';
import {
  ReportCategoryEnum,
  ReportPriorityEnum,
  ReportStatusEnum,
} from '@/constants/entity.enum.constant';

export type ReportDocument = HydratedDocument<Report>;

@Schema({ timestamps: true })
export class Report {
  @Prop({
    type: String,
    enum: ReportCategoryEnum,
    required: true,
    index: true,
  })
  category: ReportCategoryEnum;

  @Prop({
    required: true,
    trim: true,
    minlength: 5,
    maxlength: 100,
  })
  title: string;

  @Prop({
    required: true,
    minlength: 20,
    maxlength: 2000,
  })
  description: string;

  @Prop({
    required: false,
  })
  stepsToReproduce?: string;

  @Prop({
    required: false,
  })
  expectedBehavior?: string;

  @Prop({
    required: false,
  })
  actualBehavior?: string;

  @Prop({
    required: false,
  })
  browserInfo?: string;

  @Prop({
    required: false,
  })
  deviceInfo?: string;

  @Prop({
    type: [String],
    required: false,
    default: [],
  })
  attachments?: string[];

  @Prop({
    type: String,
    enum: ReportPriorityEnum,
    required: true,
    default: ReportPriorityEnum.MEDIUM,
  })
  priority: ReportPriorityEnum;

  @Prop({
    type: String,
    enum: ReportStatusEnum,
    required: true,
    default: ReportStatusEnum.PENDING,
    index: true,
  })
  status: ReportStatusEnum;

  @Prop({
    required: false,
    match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  })
  email?: string;

  @Prop({
    type: Boolean,
    required: true,
    default: false,
  })
  anonymousReport: boolean;

  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: User.name,
    required: false,
    autopopulate: true,
  })
  reportedBy?: UserDocument;

  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: User.name,
    required: false,
    autopopulate: true,
  })
  assignedTo?: UserDocument;

  @Prop({
    required: false,
  })
  adminNotes?: string;

  @Prop({
    required: false,
  })
  resolutionNotes?: string;

  @Prop({
    type: Date,
    required: false,
  })
  resolvedAt?: Date;
}

export const ReportSchema = SchemaFactory.createForClass(Report);

// Create text index for search functionality
ReportSchema.index(
  { title: 'text', description: 'text' },
  { weights: { title: 10, description: 5 } },
);

// Create compound index for better query performance
ReportSchema.index({ status: 1, priority: 1, createdAt: -1 });
ReportSchema.index({ category: 1, status: 1 });
