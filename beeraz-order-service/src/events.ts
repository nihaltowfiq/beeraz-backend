/** The queue THIS service reads from. */
export const ORDER_QUEUE = 'order_queue';

/** Queues we send events to. */
export const PAYMENT_QUEUE = 'payment_queue';
export const NOTIFICATION_QUEUE = 'notification_queue';

/** DI tokens. */
export const PAYMENT_QUEUE_CLIENT = 'PAYMENT_QUEUE_CLIENT';
export const NOTIFICATION_QUEUE_CLIENT = 'NOTIFICATION_QUEUE_CLIENT';
export const PRODUCT_SERVICE = 'PRODUCT_SERVICE';

export const EVENTS = {
  ORDER_CREATED: 'order.created', // we publish
  PAYMENT_COMPLETED: 'payment.completed', // we listen (published by payment-service)
} as const;

export interface OrderCreatedEvent {
  orderId: string;
  userId: string;
  total: number;
}

export interface PaymentCompletedEvent {
  orderId: string;
  paymentId: string;
  userId: string;
  amount: number;
}
