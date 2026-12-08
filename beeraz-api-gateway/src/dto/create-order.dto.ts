import { IsInt, IsUUID, Max, Min } from 'class-validator';

/** Note: no `userId` here. It is taken from the JWT, so nobody can order "as" someone else. */
export class CreateOrderDto {
  @IsUUID()
  productId!: string;

  @IsInt()
  @Min(1)
  @Max(100)
  quantity!: number;
}
