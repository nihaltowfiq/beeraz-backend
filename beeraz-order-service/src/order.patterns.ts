/** TCP patterns served by this service. */
export const ORDER_PATTERNS = {
  CREATE: 'order.create',
  FIND_BY_USER: 'order.find_by_user',
  FIND_ONE: 'order.find_one',
} as const;

/** TCP pattern of the product-service that we CALL (copied here: no shared package). */
export const PRODUCT_FIND_ONE = 'product.find_one';
