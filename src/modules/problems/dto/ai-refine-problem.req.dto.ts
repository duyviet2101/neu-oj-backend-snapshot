import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class AiRefineProblemReqDto {
  @IsNotEmpty()
  @IsString()
  @MaxLength(2000)
  prompt: string;
}
