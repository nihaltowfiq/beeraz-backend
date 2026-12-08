import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { ClientsModule } from '@nestjs/microservices';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { rmqClient } from './common/rabbitmq';
import { Credential } from './credential.entity';
import { NOTIFICATION_QUEUE, NOTIFICATION_QUEUE_CLIENT, USER_QUEUE, USER_QUEUE_CLIENT } from './events';

@Module({
  imports: [
    // Reads the .env file; values are then available through ConfigService.
    ConfigModule.forRoot({ isGlobal: true }),

    // This service's OWN database (database-per-service).
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres' as const,
        host: config.get<string>('DB_HOST', 'localhost'),
        port: Number(config.get('DB_PORT', 5434)),
        database: config.get<string>('DB_NAME', 'auth_db'),
        username: config.get<string>('DB_USER', 'auth_user'),
        password: config.get<string>('DB_PASSWORD', 'auth_pwd'),
        entities: [Credential],
        // LEARNING SHORTCUT: creates/updates tables automatically from the entity classes.
        // Real projects use migrations instead (see beeraz-product-service/src/database/migrations).
        synchronize: true,
      }),
    }),
    TypeOrmModule.forFeature([Credential]),

    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>('JWT_SECRET'),
        signOptions: { expiresIn: 60 * 60 }, // token valid for 1 hour (seconds)
      }),
    }),

    // Two "mailboxes" we can drop events into.
    ClientsModule.registerAsync([
      rmqClient(USER_QUEUE_CLIENT, USER_QUEUE),
      rmqClient(NOTIFICATION_QUEUE_CLIENT, NOTIFICATION_QUEUE),
    ]),
  ],
  controllers: [AuthController],
  providers: [AuthService],
})
export class AppModule {}
