import { registerAs } from '@nestjs/config';

export default registerAs('app', () => ({
  env: process.env.NODE_ENV ?? 'development',
  host: process.env.PRODUCT_SERVICE_HOST ?? '0.0.0.0',
  port: Number(process.env.PRODUCT_SERVICE_PORT ?? 4001),
}));
