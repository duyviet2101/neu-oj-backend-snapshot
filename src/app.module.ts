import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import appConfig from '@/config/app.config';
import { MongooseModule } from '@nestjs/mongoose';
import { ProblemsModule } from './modules/problems/problems.module';
import { Connection } from 'mongoose';
import { TagsModule } from './modules/tags/tags.module';
import { UsersModule } from './modules/users/users.module';
import databaseConfig from '@/database/config/database.config';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: `.env`,
      load: [appConfig, databaseConfig],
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
        },
      }),
    }),
    ProblemsModule,
    TagsModule,
    UsersModule,
  ],
})
export class AppModule {}
