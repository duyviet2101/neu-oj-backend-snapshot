import { Exclude, Expose, Type } from 'class-transformer';
import { UserResDto } from '@/modules/users/dto/user.res.dto';
import { ProblemResDto } from '@/modules/problems/dto/problem.res.dto';
import { ValidateNested } from 'class-validator';
import {
  ExamineeAccessModeEnum,
  RoleShareContestEnum,
} from '@/constants/entity.enum.constant';

export class SignUp {
  @Expose()
  @Type(() => UserResDto)
  user: UserResDto;

  @Expose()
  signUpTime: Date;

  @Expose()
  isLeaved?: boolean;

  @Expose()
  paddingTime?: number;
}

export class Problems {
  @Expose()
  index: number;

  @Expose()
  @Type(() => ProblemResDto)
  problem: ProblemResDto;

  @Expose()
  maxScore: number;
}

class SharedWith {
  @Expose()
  @Type(() => UserResDto)
  user: UserResDto;

  @Expose()
  role: RoleShareContestEnum;
}

@Exclude()
export class ExamineeSettings {
  @Expose()
  mode: ExamineeAccessModeEnum;

  @Expose()
  @Type(() => UserResDto)
  allowedUsers?: UserResDto[];
}

@Exclude()
export class ContestSettings {
  @Expose()
  @Type(() => ExamineeSettings)
  examinee: ExamineeSettings;
}

@Exclude()
export class ContestResDto {
  @Expose()
  _id: string;

  @Expose()
  name: string;

  @Expose()
  description: string;

  @Expose()
  monitoring: boolean;

  @Expose()
  startTime: Date;

  @Expose()
  endTime: Date;

  @Expose()
  duration: number;

  @Expose()
  slug: string;

  @Type(() => UserResDto)
  @Expose()
  @ValidateNested()
  createdBy: UserResDto;

  @Expose()
  createdAt: Date;

  @Type(() => UserResDto)
  @Expose()
  @ValidateNested()
  updatedBy: UserResDto;

  @Expose()
  status: string;

  @Expose()
  @Type(() => SignUp)
  signUps: SignUp[];

  @Expose()
  @Type(() => ContestSettings)
  settings: ContestSettings;

  @Expose()
  @Type(() => Problems)
  problems: Problems;

  @Expose()
  isSignedUp?: boolean;

  @Expose()
  userSignUpTime?: Date | null;

  @Expose()
  hasUserLeaved?: boolean;

  @Expose()
  sharedWith: SharedWith[];

  @Expose()
  password?: string;
}
