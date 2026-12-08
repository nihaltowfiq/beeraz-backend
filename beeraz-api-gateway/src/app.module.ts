import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ClientsModule } from './clients/clients.module';
import appConfig from './config/app.config';
import { envValidationSchema } from './config/env.validation';
import jwtConfig from './config/jwt.config';
import servicesConfig from './config/services.config';
import { AuthModule } from './modules/auth/auth.module';
import { OrdersModule } from './modules/orders/orders.module';
import { ProductsModule } from './modules/products/products.module';
import { UsersModule } from './modules/users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env'],
      load: [appConfig, jwtConfig, servicesConfig],
      validationSchema: envValidationSchema,
    }),
    ClientsModule,
    AuthModule,
    ProductsModule,
    UsersModule,
    OrdersModule,
  ],
})
export class AppModule {}
