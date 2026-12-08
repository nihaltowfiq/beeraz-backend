import { Controller } from '@nestjs/common';
import { EventPattern, MessagePattern, Payload } from '@nestjs/microservices';
import { CreateOrderDto } from './dto/create-order.dto';
import { FindOrderDto } from './dto/find-order.dto';
import { UserIdDto } from './dto/user-id.dto';
import { EVENTS, PaymentCompletedEvent } from './events';
import { ORDER_PATTERNS } from './order.patterns';
import { OrderService } from './order.service';

@Controller()
export class OrderController {
  constructor(private readonly orders: OrderService) {}

  @MessagePattern(ORDER_PATTERNS.CREATE)
  create(@Payload() dto: CreateOrderDto) {
    return this.orders.create(dto);
  }

  @MessagePattern(ORDER_PATTERNS.FIND_BY_USER)
  findByUser(@Payload() { userId }: UserIdDto) {
    return this.orders.findByUser(userId);
  }

  @MessagePattern(ORDER_PATTERNS.FIND_ONE)
  findOne(@Payload() { id, userId }: FindOrderDto) {
    return this.orders.findOne(id, userId);
  }

  @EventPattern(EVENTS.PAYMENT_COMPLETED)
  onPaymentCompleted(@Payload() event: PaymentCompletedEvent) {
    return this.orders.markPaid(event);
  }
}
