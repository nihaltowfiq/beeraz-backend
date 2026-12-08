/** Queues THIS service reads from. */
export const NOTIFICATION_QUEUE = 'notification_queue'; // user / order / payment events land here
export const PRODUCT_EVENTS_QUEUE = 'product_events_queue'; // the product-service publishes here

/** Event names we react to. */
export const EVENTS = {
  USER_REGISTERED: 'user.registered',
  ORDER_CREATED: 'order.created',
  PAYMENT_COMPLETED: 'payment.completed',
  PRODUCT_CREATED: 'product.created',
} as const;

export interface UserRegisteredEvent {
  userId: string;
  email: string;
  name: string;
}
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
export interface ProductCreatedEvent {
  productId: string;
  name: string;
  sku: string;
  price: number;
}
