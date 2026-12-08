import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';
import { Observable, throwError } from 'rxjs';
import { RpcErrorPayload } from '../exceptions/app-rpc.exception';

/**
 * Converts every error (domain RpcException, validation HttpException, unexpected Error)
 * into a serialisable `{ statusCode, message }` payload for the caller.
 */
@Catch()
export class AllRpcExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllRpcExceptionsFilter.name);

  catch(exception: unknown, _host: ArgumentsHost): Observable<never> {
    let payload: RpcErrorPayload;

    if (exception instanceof RpcException) {
      payload = exception.getError() as RpcErrorPayload;
    } else if (exception instanceof HttpException) {
      const response = exception.getResponse();
      const message =
        typeof response === 'string'
          ? response
          : ((response as { message?: string | string[] }).message ?? exception.message);
      payload = { statusCode: exception.getStatus(), message };
    } else {
      this.logger.error(
        exception instanceof Error ? (exception.stack ?? exception.message) : String(exception),
      );
      payload = { statusCode: HttpStatus.INTERNAL_SERVER_ERROR, message: 'Internal server error' };
    }

    return throwError(() => payload);
  }
}
