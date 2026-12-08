import { Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { AppModule } from './app.module';
import { RpcExceptionFilter } from './common/rpc-exception.filter';

async function bootstrap(): Promise<void> {
  // A normal Nest app that we never `listen()` on (no HTTP). We only attach microservice transports to it.
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);

  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true })); // validates DTOs
  app.useGlobalFilters(new RpcExceptionFilter()); // errors -> { statusCode, message }

  const host = config.get<string>('AUTH_SERVICE_HOST', '0.0.0.0');
  const port = Number(config.get('AUTH_SERVICE_PORT', 4002));

  // TCP: request/response, used by the API Gateway.
  app.connectMicroservice<MicroserviceOptions>(
    { transport: Transport.TCP, options: { host, port } },
    { inheritAppConfig: true },
  );

  await app.startAllMicroservices();
  new Logger('Bootstrap').log(`Auth service listening on TCP ${host}:${port}`);
}

void bootstrap();
