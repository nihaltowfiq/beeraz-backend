import { registerAs } from '@nestjs/config';

export default registerAs('rabbitmq', () => ({
  url: process.env.RABBITMQ_URL,
  eventsQueue: process.env.PRODUCT_EVENTS_QUEUE ?? 'product_events_queue',
}));
