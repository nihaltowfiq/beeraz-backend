import { IsInt, IsUUID, Max, Min } from 'class-validator';

/** The gateway adds `userId` from the JWT: the client can never choose who the order belongs to. */
export class CreateOrderDto {
  @IsUUID()
  userId!: string;

  @IsUUID()
  productId!: string;

  @IsInt()
  @Min(1)
  @Max(100)
  quantity!: number;
}
