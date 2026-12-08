import {
  GatewayTimeoutException,
  HttpException,
  HttpStatus,
  InternalServerErrorException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { TimeoutError } from 'rxjs';

/** Translates an error coming back from a microservice (TCP) into an HttpException. */
export function mapRpcErrorToHttp(error: unknown): HttpException {
  if (error instanceof TimeoutError) return new GatewayTimeoutException('Downstream service timed out');

  const err = error as { code?: string; statusCode?: number; message?: string | string[] } | undefined;

  if (err?.code === 'ECONNREFUSED' || err?.code === 'ENOTFOUND' || err?.code === 'ECONNRESET') {
    return new ServiceUnavailableException('Downstream service is unavailable');
  }
  if (typeof err?.statusCode === 'number' && err.message) {
    return new HttpException(err.message, err.statusCode as HttpStatus);
  }
  return new InternalServerErrorException('Unexpected downstream error');
}
