import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ConfigService } from '@nestjs/config';
import { type AllConfigType } from '@/config/config.type';
import helmet from 'helmet';
import * as compression from 'compression';
import { GlobalExceptionFilter } from '@/filters/global-exception.filter';
import {
  HttpStatus,
  UnprocessableEntityException,
  ValidationError,
  ValidationPipe,
} from '@nestjs/common';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.use(helmet());

  app.use(compression());

  const configService = app.get(ConfigService<AllConfigType>);

  app.useGlobalFilters(new GlobalExceptionFilter(configService));

  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      errorHttpStatusCode: HttpStatus.UNPROCESSABLE_ENTITY,
      exceptionFactory: (errors: ValidationError[]) => {
        return new UnprocessableEntityException(errors);
      },
    }),
  );

  await app.listen(configService.getOrThrow('app', { infer: true }));

  console.log(`Application is running on: ${await app.getUrl()}`);

  return app;
}
void bootstrap();
