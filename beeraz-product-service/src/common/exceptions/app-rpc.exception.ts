import { HttpStatus } from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';

/** Error payload sent back over TCP; the API Gateway maps `statusCode` to an HTTP status. */
export interface RpcErrorPayload {
  statusCode: number;
  message: string | string[];
}

export class AppRpcException extends RpcException {
  constructor(statusCode: number, message: string | string[]) {
    super({ statusCode, message } satisfies RpcErrorPayload);
  }
}

export class ProductNotFoundException extends AppRpcException {
  constructor(id: string) {
    super(HttpStatus.NOT_FOUND, `Product with id "${id}" was not found`);
  }
}

export class DuplicateSkuException extends AppRpcException {
  constructor(sku: string) {
    super(HttpStatus.CONFLICT, `A product with SKU "${sku}" already exists`);
  }
}
