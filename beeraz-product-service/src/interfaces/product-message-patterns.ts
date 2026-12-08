/**
 * TCP message patterns served by this microservice.
 * The API Gateway keeps its own copy of these strings (no shared contracts package).
 */
export const PRODUCT_PATTERNS = {
  CREATE: 'product.create',
  FIND_ALL: 'product.find_all',
  FIND_ONE: 'product.find_one',
  UPDATE: 'product.update',
  DELETE: 'product.delete',
} as const;
