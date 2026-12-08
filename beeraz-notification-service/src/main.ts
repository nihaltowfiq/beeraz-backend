import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { AppModule } from './app.module';
import { NOTIFICATION_QUEUE, PRODUCT_EVENTS_QUEUE } from './events';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule); // never `listen()`: no HTTP, no TCP
  const url = app.get(ConfigService).getOrThrow<string>('RABBITMQ_URL');

  // One RabbitMQ connection per queue we read. Same handlers serve both.
  for (const queue of [NOTIFICATION_QUEUE, PRODUCT_EVENTS_QUEUE]) {
    app.connectMicroservice<MicroserviceOptions>({
      transport: Transport.RMQ,
      options: { urls: [url], queue, queueOptions: { durable: true } },
    });
  }

  await app.startAllMicroservices();
  new Logger('Bootstrap').log(
    `Notification service listening on queues: ${NOTIFICATION_QUEUE}, ${PRODUCT_EVENTS_QUEUE}`,
  );
}

void bootstrap();
