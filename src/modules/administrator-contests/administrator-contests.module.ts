import { Module, forwardRef } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Contest, ContestSchema } from '@/schemas/contest.schema';
import { TestCasesModule } from '@/modules/test-cases/test-cases.module';
import { SubmissionsModule } from '@/modules/submissions/submissions.module';
import { AdministratorContestsController } from '@/modules/administrator-contests/administrator-contests.controller';
import { AdministratorContestsService } from '@/modules/administrator-contests/administrator-contests.service';
import { AdministratorProblemsModule } from '@/modules/administrator-problems/administrator-problems.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      {
        name: Contest.name,
        schema: ContestSchema,
      },
    ]),
    TestCasesModule,
    forwardRef(() => SubmissionsModule),
    AdministratorProblemsModule,
  ],
  controllers: [AdministratorContestsController],
  providers: [AdministratorContestsService],
  exports: [AdministratorContestsService],
})
export class AdministratorContestsModule {}
