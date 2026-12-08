/** The queue THIS service reads from. */
export const PAYMENT_QUEUE = 'payment_queue';

/** Queues we send events to. */
export const ORDER_QUEUE = 'order_queue';
export const NOTIFICATION_QUEUE = 'notification_queue';

export const ORDER_QUEUE_CLIENT = 'ORDER_QUEUE_CLIENT';
export const NOTIFICATION_QUEUE_CLIENT = 'NOTIFICATION_QUEUE_CLIENT';

export const EVENTS = {
  ORDER_CREATED: 'order.created', // we listen (published by order-service)
  PAYMENT_COMPLETED: 'payment.completed', // we publish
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
