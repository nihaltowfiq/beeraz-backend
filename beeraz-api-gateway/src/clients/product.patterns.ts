/** Message patterns of the product-service (kept locally; no shared contracts package). */
export const PRODUCT_PATTERNS = {
  CREATE: 'product.create',
  FIND_ALL: 'product.find_all',
  FIND_ONE: 'product.find_one',
  UPDATE: 'product.update',
  DELETE: 'product.delete',
} as const;
