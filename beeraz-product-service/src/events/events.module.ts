import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClientProxyFactory, Transport } from '@nestjs/microservices';
import { EVENT_BUS, EventPublisher } from './event-publisher.service';

@Module({
  providers: [
    {
      provide: EVENT_BUS,
      inject: [ConfigService],
      useFactory: (config: ConfigService) =>
        ClientProxyFactory.create({
          transport: Transport.RMQ,
          options: {
            urls: [config.getOrThrow<string>('rabbitmq.url')],
            queue: config.getOrThrow<string>('rabbitmq.eventsQueue'),
            queueOptions: { durable: true },
          },
        }),
    },
    EventPublisher,
  ],
  exports: [EventPublisher],
})
export class EventsModule {}
