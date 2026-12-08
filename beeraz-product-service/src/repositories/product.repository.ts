import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ILike, Repository } from 'typeorm';
import { Product } from '../entities/product.entity';
import { FindProductsOptions, IProductRepository } from './product.repository.interface';

/** Persistence only: no business rules live here. */
@Injectable()
export class ProductRepository implements IProductRepository {
  constructor(@InjectRepository(Product) private readonly repo: Repository<Product>) {}

  findAll({ page, limit, search }: FindProductsOptions): Promise<[Product[], number]> {
    return this.repo.findAndCount({
      where: search ? { name: ILike(`%${search}%`) } : {},
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
  }

  findById(id: string): Promise<Product | null> {
    return this.repo.findOne({ where: { id } });
  }

  findBySku(sku: string): Promise<Product | null> {
    return this.repo.findOne({ where: { sku } });
  }

  create(data: Partial<Product>): Promise<Product> {
    return this.repo.save(this.repo.create(data));
  }

  async update(id: string, data: Partial<Product>): Promise<Product | null> {
    const existing = await this.findById(id);
    if (!existing) return null;
    return this.repo.save(this.repo.merge(existing, data));
  }

  async remove(id: string): Promise<boolean> {
    const result = await this.repo.delete(id);
    return (result.affected ?? 0) > 0;
  }
}
