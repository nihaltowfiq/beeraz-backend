import { Controller } from '@nestjs/common';
import { EventPattern, MessagePattern, Payload } from '@nestjs/microservices';
import { OrderIdDto } from './dto/order-id.dto';
import { EVENTS, OrderCreatedEvent } from './events';
import { PAYMENT_PATTERNS } from './payment.patterns';
import { PaymentService } from './payment.service';

@Controller()
export class PaymentController {
  constructor(private readonly payments: PaymentService) {}

  @MessagePattern(PAYMENT_PATTERNS.FIND_BY_ORDER)
  findByOrder(@Payload() { orderId }: OrderIdDto) {
    return this.payments.findByOrder(orderId);
  }

  @EventPattern(EVENTS.ORDER_CREATED)
  onOrderCreated(@Payload() event: OrderCreatedEvent) {
    return this.payments.handleOrderCreated(event);
  }
}
