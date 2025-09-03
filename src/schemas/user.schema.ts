import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { hashPassword } from '@/utils/password.util';
import {
  AccountStatusEnum,
  LoginTypeEnum,
} from '@/constants/entity.enum.constant';

export type UserDocument = HydratedDocument<User>;

@Schema({ timestamps: true })
export class User {
  @Prop({
    required: true,
    index: true,
    trim: true,
  })
  name: string;

  @Prop({
    required: true,
    index: true,
    trim: true,
  })
  email: string;

  @Prop({
    required: false,
    enum: LoginTypeEnum,
    default: LoginTypeEnum.EMAIL,
  })
  loginType: LoginTypeEnum;

  @Prop({
    required: true,
    select: false,
  })
  password: string;

  @Prop()
  avatar: string;

  @Prop({
    type: String,
    enum: AccountStatusEnum,
    default: AccountStatusEnum.ACTIVE,
  })
  status: AccountStatusEnum;
}

export const UserSchema = SchemaFactory.createForClass(User);

UserSchema.index({ name: 'text', email: 'text' });

UserSchema.pre<UserDocument>('save', async function (next) {
  if (this.isModified('password')) {
    if (
      this.loginType &&
      this.loginType === LoginTypeEnum.MICROSOFT &&
      this.password === 'microsoft-oauth'
    ) {
      this.password = 'microsoft-oauth';
    } else {
      this.password = await hashPassword(this.password);
    }
  }
  next();
});
