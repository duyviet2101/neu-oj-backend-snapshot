import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ConfigService } from '@nestjs/config';
import { type AllConfigType } from '@/config/config.type';
import helmet from 'helmet';
// import compression from 'compression';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.use(helmet());

  // app.use(compression());

  const configService = app.get(ConfigService<AllConfigType>);

  await app.listen(configService.getOrThrow('app', { infer: true }));

  console.log(`Application is running on: ${await app.getUrl()}`);

  return app;
}
void bootstrap();
