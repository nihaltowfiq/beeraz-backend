import { Controller, Logger } from '@nestjs/common';
import { EventPattern, Payload } from '@nestjs/microservices';
import {
  EVENTS,
  OrderCreatedEvent,
  PaymentCompletedEvent,
  ProductCreatedEvent,
  UserRegisteredEvent,
} from './events';

/**
 * This service only LISTENS. It has no database, no TCP and nobody calls it.
 * A real one would send e-mail/SMS/push; to keep it simple we just log what we would send.
 * Watch this terminal while you use the API: you will see the whole system reacting.
 */
@Controller()
export class NotificationController {
  private readonly logger = new Logger('Notification');

  @EventPattern(EVENTS.USER_REGISTERED)
  onUserRegistered(@Payload() e: UserRegisteredEvent): void {
    this.logger.log(`[EMAIL] To ${e.email}: Welcome ${e.name}!`);
  }

  @EventPattern(EVENTS.ORDER_CREATED)
  onOrderCreated(@Payload() e: OrderCreatedEvent): void {
    this.logger.log(`[EMAIL] To user ${e.userId}: we received order ${e.orderId} (total ${e.total}).`);
  }

  @EventPattern(EVENTS.PAYMENT_COMPLETED)
  onPaymentCompleted(@Payload() e: PaymentCompletedEvent): void {
    this.logger.log(`[EMAIL] To user ${e.userId}: payment of ${e.amount} for order ${e.orderId} succeeded.`);
  }

  @EventPattern(EVENTS.PRODUCT_CREATED)
  onProductCreated(@Payload() e: ProductCreatedEvent): void {
    this.logger.log(`[PUSH] New product in the shop: ${e.name} (${e.price}).`);
  }
}
