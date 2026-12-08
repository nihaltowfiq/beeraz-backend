import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { TypeOrmModule } from '@nestjs/typeorm';
import { rmqClient } from './common/rabbitmq';
import {
  NOTIFICATION_QUEUE,
  NOTIFICATION_QUEUE_CLIENT,
  PAYMENT_QUEUE,
  PAYMENT_QUEUE_CLIENT,
  PRODUCT_SERVICE,
} from './events';
import { Order } from './order.entity';
import { OrderController } from './order.controller';
import { OrderService } from './order.service';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres' as const,
        host: config.get<string>('DB_HOST', 'localhost'),
        port: Number(config.get('DB_PORT', 5436)),
        database: config.get<string>('DB_NAME', 'order_db'),
        username: config.get<string>('DB_USER', 'order_user'),
        password: config.get<string>('DB_PASSWORD', 'order_pwd'),
        entities: [Order],
        synchronize: true, // LEARNING SHORTCUT, see auth-service/app.module.ts
      }),
    }),
    TypeOrmModule.forFeature([Order]),

    ClientsModule.registerAsync([
      // A TCP "phone line" to the product-service (ask and wait for the answer).
      {
        name: PRODUCT_SERVICE,
        inject: [ConfigService],
        useFactory: (config: ConfigService) => ({
          transport: Transport.TCP,
          options: {
            host: config.get<string>('PRODUCT_SERVICE_HOST', 'localhost'),
            port: Number(config.get('PRODUCT_SERVICE_PORT', 4001)),
          },
        }),
      },
      // Two RabbitMQ "mailboxes" (fire and forget).
      rmqClient(PAYMENT_QUEUE_CLIENT, PAYMENT_QUEUE),
      rmqClient(NOTIFICATION_QUEUE_CLIENT, NOTIFICATION_QUEUE),
    ]),
  ],
  controllers: [OrderController],
  providers: [OrderService],
})
export class AppModule {}
