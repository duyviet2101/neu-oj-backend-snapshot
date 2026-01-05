import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import appConfig from '@/config/app.config';
import { MongooseModule } from '@nestjs/mongoose';
import { ProblemsModule } from './modules/problems/problems.module';
import { Connection } from 'mongoose';
import { TagsModule } from './modules/tags/tags.module';
import { UsersModule } from './modules/users/users.module';
import { AuthModule } from './modules/auth/auth.module';
import databaseConfig from '@/database/config/database.config';
import AuthConfig from '@/modules/auth/config/auth.config';
import queueConfig from '@/config/queue.config';
import { LoggerModule } from 'nestjs-pino';
import { TestCasesModule } from './modules/test-cases/test-cases.module';
import { ContestsModule } from './modules/contests/contests.module';
import { SubmissionsModule } from './modules/submissions/submissions.module';
import loggerFactory from '@/utils/logger-factory';
import { CacheModule } from '@nestjs/cache-manager';
import { AdministratorContestsModule } from '@/modules/administrator-contests/administrator-contests.module';
import { AdministratorProblemsModule } from './modules/administrator-problems/administrator-problems.module';
import { createKeyv } from '@keyv/redis';
import { CacheableMemory, Keyv } from 'cacheable';
import { ActionLogsModule } from './modules/action-logs/action-logs.module';
import { BullModule } from '@nestjs/bullmq';
import { ReportsModule } from './modules/reports/reports.module';
import { FilesModule } from './modules/files/files.module';
import { PrometheusModule } from '@willsoto/nestjs-prometheus';
import { ThrottlerModule } from '@nestjs/throttler';
import { StatisticsModule } from './modules/statistics/statistics.module';
import { CodespacesModule } from './modules/codespaces/codespaces.module';
import { APP_GUARD } from '@nestjs/core';
import { CustomThrottlerGuard } from '@/guards/custom-throttler.guard';

@Module({
  providers: [
    {
      provide: APP_GUARD,
      useClass: CustomThrottlerGuard,
    },
  ],
  imports: [
    ThrottlerModule.forRoot({
      throttlers: [
        {
          ttl: 0,
          limit: 0,
        },
      ],
    }),
    PrometheusModule.register({
      path: '/neu-oj-metrics',
      defaultLabels: {
        app: 'Neu OJ',
        env: process.env.NODE_ENV,
      },
    }),
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: `.env`,
      load: [appConfig, databaseConfig, AuthConfig, queueConfig],
    }),
    MongooseModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: async (configService: ConfigService) => ({
        uri: configService.getOrThrow('database.uri', { infer: true }),
        connectionFactory: (connection: Connection) => {
          // eslint-disable-next-line @typescript-eslint/no-require-imports
          connection.plugin(require('mongoose-autopopulate'));

          return connection;
        },
        onConnectionCreate: (connection: Connection) => {
          connection.on('connected', () => {
            console.log('Connected to MongoDB');
          });
          connection.on('disconnected', () => {
            console.log('MongoDB disconnected');
          });

          connection.on('reconnected', () => {
            console.log('MongoDB reconnected');
          });

          connection.on('error', (err) => {
            console.error('MongoDB connection error:', err);
          });
        },
        connectTimeoutMS: 30000,
        socketTimeoutMS: 45000,
        serverSelectionTimeoutMS: 30000,
        maxPoolSize: 20,
        minPoolSize: 5,
        maxIdleTimeMS: 30000,
        retryWrites: true,
        retryReads: true,
      }),
    }),
    CacheModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: async (configService: ConfigService) => {
        return {
          stores: [
            createKeyv(configService.getOrThrow('app.redisUrl')),
            new Keyv({
              store: new CacheableMemory({ ttl: 60000, lruSize: 5000 }),
            }),
          ],
          ttl: 60000,
        };
      },
      isGlobal: true,
    }),
    BullModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: async (configService: ConfigService) => ({
        connection: {
          url: configService.getOrThrow('app.redisUrl'),
        },
        prefix: 'bull-queue',
      }),
    }),
    ProblemsModule,
    TagsModule,
    UsersModule,
    AuthModule,
    LoggerModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: loggerFactory,
    }),
    TestCasesModule,
    ContestsModule,
    SubmissionsModule,
    AdministratorContestsModule,
    AdministratorProblemsModule,
    ActionLogsModule,
    ReportsModule,
    FilesModule,
    StatisticsModule,
    CodespacesModule,
  ],
})
export class AppModule {}
