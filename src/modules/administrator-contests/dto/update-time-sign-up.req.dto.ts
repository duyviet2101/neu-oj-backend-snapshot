import { IsMongoId, IsNotEmpty, IsNumber } from 'class-validator';

export class UpdateTimeSignUpReqDto {
  @IsMongoId()
  @IsNotEmpty()
  examineeId: string;

  @IsNumber()
  @IsNotEmpty()
  time: number; //minutes
}
