/** RabbitMQ event names published by this service (consumed by e.g. the notification service). */
export const PRODUCT_EVENTS = {
  CREATED: 'product.created',
  UPDATED: 'product.updated',
  DELETED: 'product.deleted',
} as const;
