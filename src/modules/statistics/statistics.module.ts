import { Module } from '@nestjs/common';
import { StatisticsController } from './statistics.controller';
import { StatisticsService } from './statistics.service';
import { HttpModule } from '@nestjs/axios';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AllConfigType } from '@/config/config.type';

@Module({
  imports: [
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
  ],
  controllers: [StatisticsController],
  providers: [StatisticsService],
})
export class StatisticsModule {}
