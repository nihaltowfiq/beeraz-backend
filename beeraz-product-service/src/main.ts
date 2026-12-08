import { Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { AppModule } from './app.module';
import { AllRpcExceptionsFilter } from './common/filters/all-rpc-exceptions.filter';

async function bootstrap(): Promise<void> {
  const logger = new Logger('Bootstrap');

  // The app context is created first only to read validated configuration.
  const config = (await NestFactory.createApplicationContext(AppModule, { logger: false })).get(
    ConfigService,
  );
  const host = config.getOrThrow<string>('app.host');
  const port = config.getOrThrow<number>('app.port');

  // TCP transport: request-response channel used by the API Gateway.
  const app = await NestFactory.createMicroservice<MicroserviceOptions>(AppModule, {
    transport: Transport.TCP,
    options: { host, port },
  });

  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
  app.useGlobalFilters(new AllRpcExceptionsFilter());
  app.enableShutdownHooks();

  await app.listen();
  logger.log(`Product service listening on TCP ${host}:${port}`);
}

void bootstrap();
