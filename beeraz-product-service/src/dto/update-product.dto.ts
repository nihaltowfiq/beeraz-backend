import { PartialType } from '@nestjs/mapped-types';
import { IsUUID } from 'class-validator';
import { CreateProductDto } from './create-product.dto';

export class UpdateProductDto extends PartialType(CreateProductDto) {}

/** Message payload for `product.update`: the target id plus the fields to change. */
export class UpdateProductMessageDto extends UpdateProductDto {
  @IsUUID()
  id!: string;
}
