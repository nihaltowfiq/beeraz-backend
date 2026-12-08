/** Message patterns of the order-service and payment-service. */
export const ORDER_PATTERNS = {
  CREATE: 'order.create',
  FIND_BY_USER: 'order.find_by_user',
  FIND_ONE: 'order.find_one',
} as const;

export const PAYMENT_PATTERNS = {
  FIND_BY_ORDER: 'payment.find_by_order',
} as const;
