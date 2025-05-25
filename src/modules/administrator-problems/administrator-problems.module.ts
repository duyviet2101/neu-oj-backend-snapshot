import { Module } from '@nestjs/common';
import { AdministratorProblemsController } from './administrator-problems.controller';
import { AdministratorProblemsService } from './administrator-problems.service';
import { MongooseModule } from '@nestjs/mongoose';
import { Problem, ProblemSchema } from '@/schemas/problem.schema';
import { TestCase, TestCaseSchema } from '@/schemas/test-case.schema';
import { TagsModule } from '@/modules/tags/tags.module';
import { TestCasesModule } from '@/modules/test-cases/test-cases.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Problem.name, schema: ProblemSchema },
      { name: TestCase.name, schema: TestCaseSchema },
    ]),
    TagsModule,
    TestCasesModule,
  ],
  controllers: [AdministratorProblemsController],
  providers: [AdministratorProblemsService],
  exports: [AdministratorProblemsService],
})
export class AdministratorProblemsModule {}
