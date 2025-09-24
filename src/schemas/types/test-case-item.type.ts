import { TestCase } from '@/schemas/test-case.schema';
import {
  StatusTestCaseSubmissionEnum,
  TypeTestCaseSubmission,
} from '@/constants/entity.enum.constant';

export type TestCaseItem = {
  testCase: TestCase;
  status: StatusTestCaseSubmissionEnum;
  token: string;
  time?: string;
  memory?: number;
  type: TypeTestCaseSubmission;
};
