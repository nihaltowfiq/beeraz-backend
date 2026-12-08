import { registerAs } from '@nestjs/config';

export default registerAs('app', () => ({
  port: Number(process.env.GATEWAY_PORT ?? 4080),
  globalPrefix: process.env.GLOBAL_PREFIX ?? 'api/v1',
  corsOrigins: (process.env.CORS_ORIGINS ?? '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean),
}));
