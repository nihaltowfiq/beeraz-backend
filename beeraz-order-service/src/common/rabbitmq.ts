import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClientProxy, ClientsProviderAsyncOptions, Transport } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';

/**
 * Describes "a mailbox I can send events to": one RabbitMQ queue.
 * Register it in a module with `ClientsModule.registerAsync([rmqClient(TOKEN, QUEUE)])`,
 * then inject it with `@Inject(TOKEN) client: ClientProxy`.
 */
export const rmqClient = (name: string, queue: string): ClientsProviderAsyncOptions => ({
  name,
  inject: [ConfigService],
  useFactory: (config: ConfigService) => ({
    transport: Transport.RMQ,
    options: {
      urls: [config.getOrThrow<string>('RABBITMQ_URL')],
      queue,
      queueOptions: { durable: true }, // the queue survives a RabbitMQ restart
    },
  }),
});

const logger = new Logger('RabbitMQ');

/** Fire-and-forget: send an event; the sender never waits for (or hears from) the consumer. */
export async function publish(client: ClientProxy, pattern: string, data: object): Promise<void> {
  try {
    await firstValueFrom(client.emit(pattern, data));
    logger.log(`Published "${pattern}"`);
  } catch (error) {
    // The main work (DB write) already succeeded, so a broker problem must not fail the request.
    logger.error(`Could not publish "${pattern}": ${(error as Error).message}`);
  }
}
