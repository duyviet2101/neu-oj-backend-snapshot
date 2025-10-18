import { forwardRef, Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Contest, ContestSchema } from '@/schemas/contest.schema';
import { TestCasesModule } from '@/modules/test-cases/test-cases.module';
import { AdministratorContestsController } from '@/modules/administrator-contests/administrator-contests.controller';
import { AdministratorContestsService } from '@/modules/administrator-contests/administrator-contests.service';
import { AdministratorProblemsModule } from '@/modules/administrator-problems/administrator-problems.module';
import { Submission, SubmissionSchema } from '@/schemas/submission.schema';
import { UsersModule } from '@/modules/users/users.module';
import { SubmissionsModule } from '@/modules/submissions/submissions.module';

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
    forwardRef(() => UsersModule),
    forwardRef(() => SubmissionsModule),
  ],
  controllers: [AdministratorContestsController],
  providers: [AdministratorContestsService],
  exports: [AdministratorContestsService],
})
export class AdministratorContestsModule {}
