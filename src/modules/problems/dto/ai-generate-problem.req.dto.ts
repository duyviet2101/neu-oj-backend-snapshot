import { IsEnum, IsString, MinLength } from 'class-validator';
import { ProblemDifficultyEnum } from '@/constants/entity.enum.constant';

export class AIGenerateProblemDto {
  @IsString()
  @MinLength(5)
  requirements: string;

  @IsEnum(ProblemDifficultyEnum)
  difficulty: ProblemDifficultyEnum;

  @IsString()
  language: string; // 👈 cpp | python | java
}
