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
import { LoggerModule } from 'nestjs-pino';
import { TestCasesModule } from './modules/test-cases/test-cases.module';
import { ContestsModule } from './modules/contests/contests.module';
import { SubmissionsModule } from './modules/submissions/submissions.module';
import loggerFactory from '@/utils/logger-factory';
import { CacheModule } from '@nestjs/cache-manager';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: `.env`,
      load: [appConfig, databaseConfig, AuthConfig],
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
    CacheModule.register({
      isGlobal: true,
    }),
  ],
})
export class AppModule {}
