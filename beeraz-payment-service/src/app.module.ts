import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ClientsModule } from '@nestjs/microservices';
import { TypeOrmModule } from '@nestjs/typeorm';
import { rmqClient } from './common/rabbitmq';
import { NOTIFICATION_QUEUE, NOTIFICATION_QUEUE_CLIENT, ORDER_QUEUE, ORDER_QUEUE_CLIENT } from './events';
import { Payment } from './payment.entity';
import { PaymentController } from './payment.controller';
import { PaymentService } from './payment.service';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres' as const,
        host: config.get<string>('DB_HOST', 'localhost'),
        port: Number(config.get('DB_PORT', 5437)),
        database: config.get<string>('DB_NAME', 'payment_db'),
        username: config.get<string>('DB_USER', 'payment_user'),
        password: config.get<string>('DB_PASSWORD', 'payment_pwd'),
        entities: [Payment],
        synchronize: true, // LEARNING SHORTCUT, see auth-service/app.module.ts
      }),
    }),
    TypeOrmModule.forFeature([Payment]),
    ClientsModule.registerAsync([
      rmqClient(ORDER_QUEUE_CLIENT, ORDER_QUEUE),
      rmqClient(NOTIFICATION_QUEUE_CLIENT, NOTIFICATION_QUEUE),
    ]),
  ],
  controllers: [PaymentController],
  providers: [PaymentService],
})
export class AppModule {}
