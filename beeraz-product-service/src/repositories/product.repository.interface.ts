import { Product } from '../entities/product.entity';

export const PRODUCT_REPOSITORY = Symbol('PRODUCT_REPOSITORY');

export interface FindProductsOptions {
  page: number;
  limit: number;
  search?: string;
}

export interface IProductRepository {
  findAll(options: FindProductsOptions): Promise<[Product[], number]>;
  findById(id: string): Promise<Product | null>;
  findBySku(sku: string): Promise<Product | null>;
  create(data: Partial<Product>): Promise<Product>;
  update(id: string, data: Partial<Product>): Promise<Product | null>;
  remove(id: string): Promise<boolean>;
}
