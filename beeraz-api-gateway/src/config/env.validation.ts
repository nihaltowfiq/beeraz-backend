import * as Joi from 'joi';

export const envValidationSchema = Joi.object({
  NODE_ENV: Joi.string().valid('development', 'test', 'production').default('development'),
  GATEWAY_PORT: Joi.number().port().default(4080),
  GLOBAL_PREFIX: Joi.string().default('api/v1'),
  CORS_ORIGINS: Joi.string().default('http://localhost:5173,http://localhost:3001'),

  JWT_SECRET: Joi.string().min(16).required(),

  PRODUCT_SERVICE_HOST: Joi.string().default('localhost'),
  PRODUCT_SERVICE_PORT: Joi.number().port().default(4001),
  AUTH_SERVICE_HOST: Joi.string().default('localhost'),
  AUTH_SERVICE_PORT: Joi.number().port().default(4002),
  USER_SERVICE_HOST: Joi.string().default('localhost'),
  USER_SERVICE_PORT: Joi.number().port().default(4003),
  ORDER_SERVICE_HOST: Joi.string().default('localhost'),
  ORDER_SERVICE_PORT: Joi.number().port().default(4004),
  PAYMENT_SERVICE_HOST: Joi.string().default('localhost'),
  PAYMENT_SERVICE_PORT: Joi.number().port().default(4005),
  SERVICE_TIMEOUT_MS: Joi.number().integer().min(500).default(5000),
});
