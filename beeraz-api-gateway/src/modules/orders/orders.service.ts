import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClientProxy } from '@nestjs/microservices';
import { ORDER_SERVICE, PAYMENT_SERVICE } from '../../clients/client.tokens';
import { ORDER_PATTERNS, PAYMENT_PATTERNS } from '../../clients/order.patterns';
import { callService } from '../../common/utils/call-service';
import { CreateOrderDto } from '../../dto/create-order.dto';

@Injectable()
export class OrdersService {
  private readonly timeoutMs: number;

  constructor(
    @Inject(ORDER_SERVICE) private readonly orderClient: ClientProxy,
    @Inject(PAYMENT_SERVICE) private readonly paymentClient: ClientProxy,
    config: ConfigService,
  ) {
    this.timeoutMs = config.getOrThrow<number>('services.timeoutMs');
  }

  create(userId: string, dto: CreateOrderDto): Promise<unknown> {
    return callService(this.orderClient, ORDER_PATTERNS.CREATE, { userId, ...dto }, this.timeoutMs);
  }

  findMine(userId: string): Promise<unknown> {
    return callService(this.orderClient, ORDER_PATTERNS.FIND_BY_USER, { userId }, this.timeoutMs);
  }

  findOne(userId: string, id: string): Promise<unknown> {
    return callService(this.orderClient, ORDER_PATTERNS.FIND_ONE, { id, userId }, this.timeoutMs);
  }

  /** Gateway "orchestration": first prove the order is YOURS (order-service), then ask payment-service. */
  async findPayment(userId: string, orderId: string): Promise<unknown> {
    await this.findOne(userId, orderId);
    return callService(this.paymentClient, PAYMENT_PATTERNS.FIND_BY_ORDER, { orderId }, this.timeoutMs);
  }
}
