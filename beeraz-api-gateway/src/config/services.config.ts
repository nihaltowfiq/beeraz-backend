import { registerAs } from '@nestjs/config';

/** Hostnames/ports of downstream microservices (TCP). Add one block per service. */
export default registerAs('services', () => ({
  timeoutMs: Number(process.env.SERVICE_TIMEOUT_MS ?? 5000),
  product: {
    host: process.env.PRODUCT_SERVICE_HOST ?? 'localhost',
    port: Number(process.env.PRODUCT_SERVICE_PORT ?? 4001),
  },
  auth: {
    host: process.env.AUTH_SERVICE_HOST ?? 'localhost',
    port: Number(process.env.AUTH_SERVICE_PORT ?? 4002),
  },
  user: {
    host: process.env.USER_SERVICE_HOST ?? 'localhost',
    port: Number(process.env.USER_SERVICE_PORT ?? 4003),
  },
  order: {
    host: process.env.ORDER_SERVICE_HOST ?? 'localhost',
    port: Number(process.env.ORDER_SERVICE_PORT ?? 4004),
  },
  payment: {
    host: process.env.PAYMENT_SERVICE_HOST ?? 'localhost',
    port: Number(process.env.PAYMENT_SERVICE_PORT ?? 4005),
  },
}));
