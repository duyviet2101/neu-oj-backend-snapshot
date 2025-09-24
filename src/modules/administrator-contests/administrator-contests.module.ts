import { forwardRef, Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Contest, ContestSchema } from '@/schemas/contest.schema';
import { TestCasesModule } from '@/modules/test-cases/test-cases.module';
import { AdministratorContestsController } from '@/modules/administrator-contests/administrator-contests.controller';
import { AdministratorContestsService } from '@/modules/administrator-contests/administrator-contests.service';
import { AdministratorProblemsModule } from '@/modules/administrator-problems/administrator-problems.module';
import { Submission, SubmissionSchema } from '@/schemas/submission.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      {
        name: Contest.name,
        schema: ContestSchema,
      },
      {
        name: Submission.name,
        schema: SubmissionSchema,
      },
    ]),
    TestCasesModule,
    forwardRef(() => AdministratorProblemsModule),
  ],
  controllers: [AdministratorContestsController],
  providers: [AdministratorContestsService],
  exports: [AdministratorContestsService],
})
export class AdministratorContestsModule {}
