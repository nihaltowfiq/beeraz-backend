import { Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { publish } from './common/rabbitmq';
import {
  EVENTS,
  NOTIFICATION_QUEUE_CLIENT,
  ORDER_QUEUE_CLIENT,
  OrderCreatedEvent,
  PaymentCompletedEvent,
} from './events';
import { Payment } from './payment.entity';

@Injectable()
export class PaymentService {
  private readonly logger = new Logger(PaymentService.name);

  constructor(
    @InjectRepository(Payment) private readonly payments: Repository<Payment>,
    @Inject(ORDER_QUEUE_CLIENT) private readonly orderQueue: ClientProxy,
    @Inject(NOTIFICATION_QUEUE_CLIENT) private readonly notificationQueue: ClientProxy,
  ) {}

  /** Reaction to the `order.created` event. */
  async handleOrderCreated(event: OrderCreatedEvent): Promise<void> {
    // Idempotency: RabbitMQ may deliver an event twice. Never charge twice.
    if (await this.payments.findOneBy({ orderId: event.orderId })) return;

    // A real service would call Stripe/PayPal here. We pretend it always works.
    const payment = await this.payments.save(
      this.payments.create({
        orderId: event.orderId,
        userId: event.userId,
        amount: event.total,
        status: 'PAID',
      }),
    );
    this.logger.log(`Payment ${payment.id} for order ${event.orderId}: ${payment.amount}`);

    const done: PaymentCompletedEvent = {
      orderId: payment.orderId,
      paymentId: payment.id,
      userId: payment.userId,
      amount: payment.amount,
    };
    await publish(this.orderQueue, EVENTS.PAYMENT_COMPLETED, done); // order-service marks the order PAID
    await publish(this.notificationQueue, EVENTS.PAYMENT_COMPLETED, done); // notification-service sends a receipt
  }

  async findByOrder(orderId: string): Promise<Payment> {
    const payment = await this.payments.findOneBy({ orderId });
    if (!payment) throw new NotFoundException(`No payment for order "${orderId}" yet`);
    return payment;
  }
}
