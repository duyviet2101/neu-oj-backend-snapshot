import { PageOptionsDto } from '@/common/dto/offset-pagination/page-options.dto';
import { IsBoolean, IsEnum, IsIn, IsOptional, IsString } from 'class-validator';
import { Transform } from 'class-transformer';
import {
  ProblemDifficultyEnum,
  StatusProblemEnum,
} from '@/constants/entity.enum.constant';

export class ListProblemReqDto extends PageOptionsDto {
  @IsBoolean()
  @IsOptional()
  @Transform(({ value }) => {
    if (typeof value === 'string') {
      return value.toLowerCase() === 'true';
    }
    return value;
  })
  published?: boolean;

  @IsEnum(StatusProblemEnum)
  @IsOptional()
  @Transform(({ value }) => {
    // Convert empty string to undefined
    if (value === '' || value === null) {
      return undefined;
    }
    return value;
  })
  status?: StatusProblemEnum;

  @IsBoolean()
  @IsOptional()
  @Transform(({ value }) => {
    if (typeof value === 'string') {
      return value.toLowerCase() === 'true';
    }
    return value;
  })
  projection?: boolean = true;

  @IsBoolean()
  @IsOptional()
  @Transform(({ value }) => {
    if (typeof value === 'string') {
      return value.toLowerCase() === 'true';
    }
    return value;
  })
  takeAll?: boolean = false;

  @IsString()
  @IsOptional()
  @Transform(({ value }) => {
    // Convert empty string to undefined
    if (value === '' || value === null) {
      return undefined;
    }
    return value;
  })
  tag?: string;

  @IsBoolean()
  @IsOptional()
  @Transform(({ value }) => {
    if (typeof value === 'string') {
      return value.toLowerCase() === 'true';
    }
    return value;
  })
  checkStatus?: boolean = false;

  @IsBoolean()
  @IsOptional()
  @Transform(({ value }) => {
    if (typeof value === 'string') {
      return value.toLowerCase() === 'true';
    }
    return value;
  })
  includeACPercent?: boolean = false;

  @IsEnum(ProblemDifficultyEnum)
  @IsOptional()
  @Transform(({ value }) => {
    // Convert empty string to undefined
    if (value === '' || value === null) {
      return undefined;
    }
    return value;
  })
  difficulty?: ProblemDifficultyEnum;

  @IsIn(['name', 'difficulty', 'isSolved', 'createdAt'])
  @IsOptional()
  @Transform(({ value }) => {
    // Convert empty string to undefined
    if (value === '' || value === null) {
      return undefined;
    }
    return value;
  })
  sortBy?: 'name' | 'difficulty' | 'isSolved' | 'createdAt' = 'createdAt';
}
