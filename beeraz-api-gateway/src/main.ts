import { Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { ResponseInterceptor } from './common/interceptors/response.interceptor';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);

  app.setGlobalPrefix(config.getOrThrow<string>('app.globalPrefix'));
  app.enableCors({ origin: config.getOrThrow<string[]>('app.corsOrigins') });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
  app.useGlobalFilters(new AllExceptionsFilter());
  app.useGlobalInterceptors(new ResponseInterceptor());
  app.enableShutdownHooks();

  // Swagger UI at /docs. Only the gateway has one: it is the only HTTP surface.
  const swagger = new DocumentBuilder()
    .setTitle('Beeraz API')
    .setDescription(
      'Public REST API (gateway). Every successful response is wrapped as `{ success: true, data }`. ' +
        'Get a token with POST /auth/login, then click Authorize.',
    )
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('docs', app, SwaggerModule.createDocument(app, swagger));

  const port = config.getOrThrow<number>('app.port');
  await app.listen(port);
  new Logger('Bootstrap').log(`API Gateway listening on http://localhost:${port}`);
}

void bootstrap();
