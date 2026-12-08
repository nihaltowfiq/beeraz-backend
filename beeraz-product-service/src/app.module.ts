import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ProductController } from './controllers/product.controller';
import appConfig from './config/app.config';
import databaseConfig from './config/database.config';
import rabbitmqConfig from './config/rabbitmq.config';
import { envValidationSchema } from './config/env.validation';
import { DatabaseModule } from './database/database.module';
import { EventsModule } from './events/events.module';
import { PRODUCT_REPOSITORY } from './repositories/product.repository.interface';
import { ProductRepository } from './repositories/product.repository';
import { ProductService } from './services/product.service';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env'],
      load: [appConfig, databaseConfig, rabbitmqConfig],
      validationSchema: envValidationSchema,
    }),
    DatabaseModule,
    EventsModule,
  ],
  controllers: [ProductController],
  providers: [ProductService, { provide: PRODUCT_REPOSITORY, useClass: ProductRepository }],
})
export class AppModule {}
