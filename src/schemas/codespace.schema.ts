import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema } from 'mongoose';
import { User, UserDocument } from '@/schemas/user.schema';
import {
  RoleShareCodespaceEnum,
  StatusCodespaceEnum,
} from '@/constants/entity.enum.constant';
import { nanoid } from 'nanoid';
import { FileMap, FileNode } from '@/schemas/problem.schema';

type Collaborator = {
  user: UserDocument;
  role: RoleShareCodespaceEnum;
  addedAt: Date;
};

export type CodespaceDocument = HydratedDocument<Codespace>;

@Schema({ timestamps: true })
export class Codespace {
  @Prop({
    type: String,
    required: true,
    unique: true,
    default: () => nanoid(12),
  })
  _id: string;

  @Prop({
    type: String,
    default: 'Untitled',
  })
  title: string;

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
    required: true,
  })
  content: {
    structure: FileNode;
    files: FileMap;
    filesDetail?: {
      fileName: string;
      languageId: number;
      languageName: string;
    }[];
  };

  @Prop({
    type: String,
    enum: StatusCodespaceEnum,
    default: StatusCodespaceEnum.PUBLIC,
  })
  status: StatusCodespaceEnum;

  @Prop({
    type: [
      {
        user: {
          type: MongooseSchema.Types.ObjectId,
          ref: User.name,
          required: true,
          autopopulate: true,
        },
        role: {
          type: String,
          enum: RoleShareCodespaceEnum,
          required: true,
        },
        addedAt: {
          type: Date,
          default: Date.now,
        },
        _id: false,
      },
    ],
  })
  collaborators: Collaborator[];

  @Prop({
    type: String,
    required: false,
  })
  password?: string;

  @Prop({
    type: Date,
    required: false,
  })
  expiresAt?: Date;

  @Prop({
    type: Number,
    default: 0,
  })
  viewCount: number;

  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: User.name,
    autopopulate: true,
  })
  lastEditedBy: UserDocument;

  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: User.name,
    autopopulate: true,
  })
  createdBy: UserDocument;
}

export const CodespaceSchema = SchemaFactory.createForClass(Codespace);

CodespaceSchema.index(
  {
    title: 'text',
  },
  {
    name: 'title_text',
    language_override: 'indexLanguage',
  },
);

CodespaceSchema.index({ status: 1 });
CodespaceSchema.index({ createdAt: -1 });
