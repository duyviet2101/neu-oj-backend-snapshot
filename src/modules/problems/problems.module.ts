import { forwardRef, Module } from '@nestjs/common';
import { ProblemsController } from './problems.controller';
import { ProblemsService } from './problems.service';
import { MongooseModule } from '@nestjs/mongoose';
import { Problem, ProblemSchema } from '@/schemas/problem.schema';
import { TagsModule } from '@/modules/tags/tags.module';
import { TestCase, TestCaseSchema } from '@/schemas/test-case.schema';
import {
  ProblemSubmission,
  ProblemSubmissionSchema,
} from '@/schemas/problem-submission.schema';
import { AIModule } from '@/modules/ai/ai.module'; // 👈 IMPORT MODULE

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Problem.name, schema: ProblemSchema },
      { name: TestCase.name, schema: TestCaseSchema },
      { name: ProblemSubmission.name, schema: ProblemSubmissionSchema },
    ]),
    forwardRef(() => TagsModule),
    AIModule, // 👈 THÊM DÒNG NÀY
  ],
  controllers: [ProblemsController],
  providers: [ProblemsService], // 👈 XOÁ AIService
  exports: [ProblemsService],
})
export class ProblemsModule {}
