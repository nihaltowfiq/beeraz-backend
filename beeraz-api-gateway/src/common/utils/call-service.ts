import { ClientProxy } from '@nestjs/microservices';
import { catchError, firstValueFrom, throwError, timeout } from 'rxjs';
import { mapRpcErrorToHttp } from './rpc-error.mapper';

/**
 * Sends a request to a microservice and waits for the answer.
 *  - gives up after `timeoutMs` (-> 504)
 *  - turns `{ statusCode, message }` errors from the service into HTTP errors
 */
export function callService<T = unknown>(
  client: ClientProxy,
  pattern: string,
  payload: object,
  timeoutMs: number,
): Promise<T> {
  return firstValueFrom(
    client.send<T>(pattern, payload).pipe(
      timeout(timeoutMs),
      catchError((error: unknown) => throwError(() => mapRpcErrorToHttp(error))),
    ),
  );
}
