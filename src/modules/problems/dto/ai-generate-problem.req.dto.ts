import {
  IsArray,
  IsEnum,
  IsInt,
  IsString,
  MinLength,
  ArrayNotEmpty,
} from 'class-validator';
import { ProblemDifficultyEnum } from '@/constants/entity.enum.constant';

export class AIGenerateProblemDto {
  @IsString()
  @MinLength(5)
  requirements: string;

  @IsEnum(ProblemDifficultyEnum)
  difficulty: ProblemDifficultyEnum;

  @IsArray()
  @ArrayNotEmpty()
  @IsInt({ each: true })
  languageIds: number[]; // 👈 gửi id thay vì tên ngôn ngữ
}
