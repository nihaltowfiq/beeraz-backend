import { Inject, Injectable, Logger } from '@nestjs/common';
import { DuplicateSkuException, ProductNotFoundException } from '../common/exceptions/app-rpc.exception';
import { CreateProductDto } from '../dto/create-product.dto';
import { ListProductsQueryDto } from '../dto/list-products-query.dto';
import { UpdateProductDto } from '../dto/update-product.dto';
import { Product } from '../entities/product.entity';
import { EventPublisher } from '../events/event-publisher.service';
import { PRODUCT_EVENTS } from '../events/product-event-patterns';
import { ProductCreatedEvent } from '../events/product-created.event';
import { ProductDeletedEvent } from '../events/product-deleted.event';
import { ProductUpdatedEvent } from '../events/product-updated.event';
import { PaginatedResult } from '../interfaces/paginated-result.interface';
import { IProductRepository, PRODUCT_REPOSITORY } from '../repositories/product.repository.interface';

/** Business rules and workflows. Talks to the database only through the repository. */
@Injectable()
export class ProductService {
  private readonly logger = new Logger(ProductService.name);

  constructor(
    @Inject(PRODUCT_REPOSITORY) private readonly products: IProductRepository,
    private readonly events: EventPublisher,
  ) {}

  async create(dto: CreateProductDto): Promise<Product> {
    if (await this.products.findBySku(dto.sku)) throw new DuplicateSkuException(dto.sku);

    const product = await this.products.create({ ...dto, description: dto.description ?? null });
    this.logger.log(`Product created: ${product.id}`);
    await this.events.publish(
      PRODUCT_EVENTS.CREATED,
      new ProductCreatedEvent(product.id, product.name, product.sku, product.price),
    );
    return product;
  }

  async findAll(query: ListProductsQueryDto): Promise<PaginatedResult<Product>> {
    const [items, total] = await this.products.findAll(query);
    return { items, total, page: query.page, limit: query.limit };
  }

  async findOne(id: string): Promise<Product> {
    const product = await this.products.findById(id);
    if (!product) throw new ProductNotFoundException(id);
    return product;
  }

  async update(id: string, dto: UpdateProductDto): Promise<Product> {
    if (dto.sku) {
      const sameSku = await this.products.findBySku(dto.sku);
      if (sameSku && sameSku.id !== id) throw new DuplicateSkuException(dto.sku);
    }

    const updated = await this.products.update(id, dto);
    if (!updated) throw new ProductNotFoundException(id);

    this.logger.log(`Product updated: ${id}`);
    await this.events.publish(PRODUCT_EVENTS.UPDATED, new ProductUpdatedEvent(id, { ...dto }));
    return updated;
  }

  async remove(id: string): Promise<{ id: string; deleted: true }> {
    if (!(await this.products.remove(id))) throw new ProductNotFoundException(id);

    this.logger.log(`Product deleted: ${id}`);
    await this.events.publish(PRODUCT_EVENTS.DELETED, new ProductDeletedEvent(id));
    return { id, deleted: true };
  }
}
