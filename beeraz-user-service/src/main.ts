import { Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { AppModule } from './app.module';
import { RpcExceptionFilter } from './common/rpc-exception.filter';
import { USER_QUEUE } from './events';

async function bootstrap(): Promise<void> {
  // "Hybrid" app: one process, two ways to be reached (TCP + RabbitMQ). We never `listen()` for HTTP.
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);

  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  app.useGlobalFilters(new RpcExceptionFilter());

  const host = config.get<string>('USER_SERVICE_HOST', '0.0.0.0');
  const port = Number(config.get('USER_SERVICE_PORT', 4003));

  // 1) TCP: request/response, used by the API Gateway.
  app.connectMicroservice<MicroserviceOptions>(
    { transport: Transport.TCP, options: { host, port } },
    { inheritAppConfig: true },
  );

  // 2) RabbitMQ: we READ events from our own queue.
  app.connectMicroservice<MicroserviceOptions>(
    {
      transport: Transport.RMQ,
      options: {
        urls: [config.getOrThrow<string>('RABBITMQ_URL')],
        queue: USER_QUEUE,
        queueOptions: { durable: true },
      },
    },
    { inheritAppConfig: true },
  );

  await app.startAllMicroservices();
  new Logger('Bootstrap').log(`User service: TCP ${host}:${port} + RabbitMQ queue "${USER_QUEUE}"`);
}

void bootstrap();
