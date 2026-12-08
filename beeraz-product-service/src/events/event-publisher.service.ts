import { Inject, Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';

export const EVENT_BUS = Symbol('EVENT_BUS');

/** Publishes asynchronous business events to RabbitMQ (fire-and-forget). */
@Injectable()
export class EventPublisher implements OnModuleInit {
  private readonly logger = new Logger(EventPublisher.name);

  constructor(@Inject(EVENT_BUS) private readonly client: ClientProxy) {}

  async onModuleInit(): Promise<void> {
    try {
      await this.client.connect();
    } catch (error) {
      // The connection manager keeps retrying; the service stays usable meanwhile.
      this.logger.warn(`RabbitMQ not reachable yet: ${(error as Error).message}`);
    }
  }

  async publish(pattern: string, event: object): Promise<void> {
    try {
      await firstValueFrom(this.client.emit(pattern, event));
      this.logger.debug(`Published event "${pattern}"`);
    } catch (error) {
      // A failed event must never fail the business operation that already succeeded.
      this.logger.error(`Failed to publish event "${pattern}": ${(error as Error).message}`);
    }
  }
}
