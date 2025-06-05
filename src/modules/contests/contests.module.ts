import { Module } from '@nestjs/common';
import { ContestsController } from './contests.controller';
import { ContestsService } from './contests.service';
import { MongooseModule } from '@nestjs/mongoose';
import { Contest, ContestSchema } from '@/schemas/contest.schema';
import { ProblemsModule } from '@/modules/problems/problems.module';
import { TestCasesModule } from '@/modules/test-cases/test-cases.module';
import { SubmissionsModule } from '@/modules/submissions/submissions.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      {
        name: Contest.name,
        schema: ContestSchema,
      },
    ]),
    ProblemsModule,
    TestCasesModule,
    SubmissionsModule,
  ],
  controllers: [ContestsController],
  providers: [ContestsService],
  exports: [ContestsService],
})
export class ContestsModule {}
