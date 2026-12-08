import {
  BadRequestException,
  HttpException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { InjectRepository } from '@nestjs/typeorm';
import { firstValueFrom, timeout } from 'rxjs';
import { Repository } from 'typeorm';
import { publish } from './common/rabbitmq';
import { CreateOrderDto } from './dto/create-order.dto';
import {
  EVENTS,
  NOTIFICATION_QUEUE_CLIENT,
  OrderCreatedEvent,
  PAYMENT_QUEUE_CLIENT,
  PaymentCompletedEvent,
  PRODUCT_SERVICE,
} from './events';
import { Order } from './order.entity';
import { PRODUCT_FIND_ONE } from './order.patterns';

interface ProductInfo {
  id: string;
  name: string;
  price: number;
  stock: number;
  isActive: boolean;
}

@Injectable()
export class OrderService {
  private readonly logger = new Logger(OrderService.name);

  constructor(
    @InjectRepository(Order) private readonly orders: Repository<Order>,
    @Inject(PRODUCT_SERVICE) private readonly productService: ClientProxy,
    @Inject(PAYMENT_QUEUE_CLIENT) private readonly paymentQueue: ClientProxy,
    @Inject(NOTIFICATION_QUEUE_CLIENT) private readonly notificationQueue: ClientProxy,
  ) {}

  async create(dto: CreateOrderDto): Promise<Order> {
    // 1) SYNCHRONOUS call (TCP): we need the price right now, so we ask and wait.
    const product = await this.getProduct(dto.productId);
    if (!product.isActive || product.stock < dto.quantity) {
      throw new BadRequestException('Product is not available in that quantity');
    }

    // 2) Save in OUR database.
    const order = await this.orders.save(
      this.orders.create({
        userId: dto.userId,
        productId: product.id,
        productName: product.name,
        unitPrice: product.price,
        quantity: dto.quantity,
        total: Math.round(product.price * dto.quantity * 100) / 100,
        status: 'PENDING',
      }),
    );

    // 3) ASYNCHRONOUS events (RabbitMQ): "an order exists". We do not wait for payment or e-mail.
    const event: OrderCreatedEvent = { orderId: order.id, userId: order.userId, total: order.total };
    await publish(this.paymentQueue, EVENTS.ORDER_CREATED, event);
    await publish(this.notificationQueue, EVENTS.ORDER_CREATED, event);
    return order;
  }

  findByUser(userId: string): Promise<Order[]> {
    return this.orders.find({ where: { userId }, order: { createdAt: 'DESC' } });
  }

  async findOne(id: string, userId: string): Promise<Order> {
    // Filtering by userId too means users can only see THEIR orders.
    const order = await this.orders.findOneBy({ id, userId });
    if (!order) throw new NotFoundException(`Order "${id}" not found`);
    return order;
  }

  /** Reaction to the `payment.completed` event. */
  async markPaid(event: PaymentCompletedEvent): Promise<void> {
    await this.orders.update({ id: event.orderId }, { status: 'PAID' });
    this.logger.log(`Order ${event.orderId} is now PAID`);
  }

  private async getProduct(id: string): Promise<ProductInfo> {
    try {
      return await firstValueFrom(
        this.productService.send<ProductInfo>(PRODUCT_FIND_ONE, { id }).pipe(timeout(5000)),
      );
    } catch (error) {
      // The product-service answers errors as { statusCode, message } (e.g. 404 not found).
      const err = error as { statusCode?: number; message?: string | string[] };
      if (err.statusCode) throw new HttpException(err.message ?? 'Product error', err.statusCode);
      throw new ServiceUnavailableException('Product service is unavailable');
    }
  }
}
