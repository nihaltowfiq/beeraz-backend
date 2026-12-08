import { Global, Module, Provider } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClientProxyFactory, Transport } from '@nestjs/microservices';
import { AUTH_SERVICE, ORDER_SERVICE, PAYMENT_SERVICE, PRODUCT_SERVICE, USER_SERVICE } from './client.tokens';

/**
 * Builds one ClientProxy (TCP) for a downstream microservice.
 * Host/port come from `config/services.config.ts`, so the same code works locally and in Docker.
 */
const tcpClient = (token: symbol, configKey: string): Provider => ({
  provide: token,
  inject: [ConfigService],
  useFactory: (config: ConfigService) =>
    ClientProxyFactory.create({
      transport: Transport.TCP,
      options: {
        host: config.getOrThrow<string>(`services.${configKey}.host`),
        port: config.getOrThrow<number>(`services.${configKey}.port`),
      },
    }),
});

const clients = [
  tcpClient(PRODUCT_SERVICE, 'product'),
  tcpClient(AUTH_SERVICE, 'auth'),
  tcpClient(USER_SERVICE, 'user'),
  tcpClient(ORDER_SERVICE, 'order'),
  tcpClient(PAYMENT_SERVICE, 'payment'),
];

@Global()
@Module({
  providers: clients,
  exports: clients,
})
export class ClientsModule {}
