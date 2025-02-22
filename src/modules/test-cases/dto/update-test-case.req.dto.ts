import { PartialType } from '@nestjs/mapped-types';
import { CreateTestCaseReqDto } from '@/modules/test-cases/dto/create-test-case.req.dto';

export class UpdateTestCaseReqDto extends PartialType(CreateTestCaseReqDto) {}
