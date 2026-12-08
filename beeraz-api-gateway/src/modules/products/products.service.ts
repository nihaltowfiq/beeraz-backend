import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClientProxy } from '@nestjs/microservices';
import { catchError, firstValueFrom, throwError, timeout } from 'rxjs';
import { PRODUCT_SERVICE } from '../../clients/client.tokens';
import { PRODUCT_PATTERNS } from '../../clients/product.patterns';
import { mapRpcErrorToHttp } from '../../common/utils/rpc-error.mapper';
import { CreateProductDto } from '../../dto/create-product.dto';
import { ListProductsQueryDto } from '../../dto/list-products-query.dto';
import { UpdateProductDto } from '../../dto/update-product.dto';

/**
 * Gateway-side orchestration: forwards each call to the product-service over TCP.
 * No business logic and no database access here.
 */
@Injectable()
export class ProductsService {
  private readonly timeoutMs: number;

  constructor(
    @Inject(PRODUCT_SERVICE) private readonly client: ClientProxy,
    config: ConfigService,
  ) {
    this.timeoutMs = config.getOrThrow<number>('services.timeoutMs');
  }

  findAll(query: ListProductsQueryDto): Promise<unknown> {
    return this.send(PRODUCT_PATTERNS.FIND_ALL, query);
  }

  findOne(id: string): Promise<unknown> {
    return this.send(PRODUCT_PATTERNS.FIND_ONE, { id });
  }

  create(dto: CreateProductDto): Promise<unknown> {
    return this.send(PRODUCT_PATTERNS.CREATE, dto);
  }

  update(id: string, dto: UpdateProductDto): Promise<unknown> {
    return this.send(PRODUCT_PATTERNS.UPDATE, { id, ...dto });
  }

  remove(id: string): Promise<unknown> {
    return this.send(PRODUCT_PATTERNS.DELETE, { id });
  }

  private send<T = unknown>(pattern: string, payload: object): Promise<T> {
    return firstValueFrom(
      this.client.send<T>(pattern, payload).pipe(
        timeout(this.timeoutMs),
        catchError((error: unknown) => throwError(() => mapRpcErrorToHttp(error))),
      ),
    );
  }
}
