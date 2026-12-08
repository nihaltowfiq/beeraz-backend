import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { CreateProductDto } from '../dto/create-product.dto';
import { ListProductsQueryDto } from '../dto/list-products-query.dto';
import { ProductIdDto } from '../dto/product-id.dto';
import { UpdateProductMessageDto } from '../dto/update-product.dto';
import { PRODUCT_PATTERNS } from '../interfaces/product-message-patterns';
import { ProductService } from '../services/product.service';

/** Handles TCP messages from the API Gateway and delegates to the service. */
@Controller()
export class ProductController {
  constructor(private readonly productService: ProductService) {}

  @MessagePattern(PRODUCT_PATTERNS.CREATE)
  create(@Payload() dto: CreateProductDto) {
    return this.productService.create(dto);
  }

  @MessagePattern(PRODUCT_PATTERNS.FIND_ALL)
  findAll(@Payload() query: ListProductsQueryDto) {
    return this.productService.findAll(query);
  }

  @MessagePattern(PRODUCT_PATTERNS.FIND_ONE)
  findOne(@Payload() { id }: ProductIdDto) {
    return this.productService.findOne(id);
  }

  @MessagePattern(PRODUCT_PATTERNS.UPDATE)
  update(@Payload() { id, ...changes }: UpdateProductMessageDto) {
    return this.productService.update(id, changes);
  }

  @MessagePattern(PRODUCT_PATTERNS.DELETE)
  remove(@Payload() { id }: ProductIdDto) {
    return this.productService.remove(id);
  }
}
