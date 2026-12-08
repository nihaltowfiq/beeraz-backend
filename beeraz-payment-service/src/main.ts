import { Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { AppModule } from './app.module';
import { RpcExceptionFilter } from './common/rpc-exception.filter';
import { PAYMENT_QUEUE } from './events';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule); // hybrid app, never `listen()` for HTTP
  const config = app.get(ConfigService);

  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  app.useGlobalFilters(new RpcExceptionFilter());

  const host = config.get<string>('PAYMENT_SERVICE_HOST', '0.0.0.0');
  const port = Number(config.get('PAYMENT_SERVICE_PORT', 4005));

  app.connectMicroservice<MicroserviceOptions>(
    { transport: Transport.TCP, options: { host, port } },
    { inheritAppConfig: true },
  );
  app.connectMicroservice<MicroserviceOptions>(
    {
      transport: Transport.RMQ,
      options: {
        urls: [config.getOrThrow<string>('RABBITMQ_URL')],
        queue: PAYMENT_QUEUE,
        queueOptions: { durable: true },
      },
    },
    { inheritAppConfig: true },
  );

  await app.startAllMicroservices();
  new Logger('Bootstrap').log(`Payment service: TCP ${host}:${port} + RabbitMQ queue "${PAYMENT_QUEUE}"`);
}

void bootstrap();
