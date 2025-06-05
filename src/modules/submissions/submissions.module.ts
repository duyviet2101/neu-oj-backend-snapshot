import { forwardRef, Module } from '@nestjs/common';
import { SubmissionsController } from './submissions.controller';
import { SubmissionsService } from './submissions.service';
import { MongooseModule } from '@nestjs/mongoose';
import { Submission, SubmissionSchema } from '@/schemas/submission.schema';
import { HttpModule } from '@nestjs/axios';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AllConfigType } from '@/config/config.type';
import { TestCasesModule } from '@/modules/test-cases/test-cases.module';
import { AdministratorContestsModule } from '@/modules/administrator-contests/administrator-contests.module';
import { ContestsModule } from '@/modules/contests/contests.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Submission.name, schema: SubmissionSchema },
    ]),
    HttpModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: async (configService: ConfigService<AllConfigType>) => ({
        baseURL: configService.getOrThrow('app.judgeApiUrl', { infer: true }),
        headers: {
          'X-Auth-User': configService.getOrThrow('app.judgeAuthToken', {
            infer: true,
          }),
        },
        timeout: 10 * 60 * 1000,
      }),
    }),
    TestCasesModule,
    forwardRef(() => AdministratorContestsModule),
    forwardRef(() => ContestsModule),
  ],
  controllers: [SubmissionsController],
  providers: [SubmissionsService],
  exports: [MongooseModule],
})
export class SubmissionsModule {}
