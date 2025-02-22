import { Module } from '@nestjs/common';
import { TestCasesService } from './test-cases.service';
import { MongooseModule } from '@nestjs/mongoose';
import { TestCase, TestCaseSchema } from '@/schemas/test-case.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: TestCase.name, schema: TestCaseSchema },
    ]),
  ],
  providers: [TestCasesService],
  exports: [TestCasesService, MongooseModule],
})
export class TestCasesModule {}
