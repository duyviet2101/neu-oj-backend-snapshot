import { CreateProblemReqDto } from '@/modules/problems/dto/create-problem.req.dto';
import { PartialType } from '@nestjs/mapped-types';

export class UpdateProblemReqDto extends PartialType(CreateProblemReqDto) {}
