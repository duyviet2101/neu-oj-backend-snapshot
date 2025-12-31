import { NestFactory, Reflector } from '@nestjs/core';
import { AppModule } from './app.module';
import { ConfigService } from '@nestjs/config';
import { type AllConfigType } from '@/config/config.type';
import helmet from 'helmet';
import compression from 'compression';
import { GlobalExceptionFilter } from '@/filters/global-exception.filter';
import { AuthGuard } from '@/guards/auth.guard';
import { AuthService } from '@/modules/auth/auth.service';
import { Logger } from 'nestjs-pino';
import bodyParser from 'body-parser';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import {
  HttpStatus,
  UnprocessableEntityException,
  ValidationError,
  ValidationPipe,
} from '@nestjs/common';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    bufferLogs: true,
  });
  // app.setGlobalPrefix('codelab/api-be');
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-expect-error
  app.set('trust proxy', 'loopback');

  app.useLogger(app.get(Logger));

  app.use(helmet());

  app.use(compression());

  app.use(
    bodyParser.json({
      limit: '50mb',
      type: ['application/json', 'text/plain'],
    }),
  );
  app.use(
    bodyParser.urlencoded({
      limit: '50mb',
      extended: true,
      type: 'application/x-www-form-urlencoded',
    }),
  );

  const configService = app.get(ConfigService<AllConfigType>);
  const reflector = app.get(Reflector);
  const corsOrigin = configService.getOrThrow('app.corsOrigin', {
    infer: true,
  });

  app.enableCors({
    origin: corsOrigin,
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
    allowedHeaders: 'Content-Type, Accept, Authorization',
    credentials: true,
  });
  console.info('CORS Origin:', corsOrigin);

  const cacheManager = app.get(CACHE_MANAGER);
  app.useGlobalGuards(
    new AuthGuard(reflector, app.get(AuthService), cacheManager),
  );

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

  await app.listen(configService.getOrThrow('app', { infer: true }), '0.0.0.0');

  console.log(`Application is running on: ${await app.getUrl()}`);

  return app;
}
void bootstrap();
