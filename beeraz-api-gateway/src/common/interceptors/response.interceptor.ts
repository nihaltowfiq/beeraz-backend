import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable, map } from 'rxjs';

/** Wraps every successful response as `{ success: true, data }`. */
@Injectable()
export class ResponseInterceptor implements NestInterceptor {
  intercept(_context: ExecutionContext, next: CallHandler): Observable<{ success: true; data: unknown }> {
    return next.handle().pipe(map((data: unknown) => ({ success: true as const, data })));
  }
}
