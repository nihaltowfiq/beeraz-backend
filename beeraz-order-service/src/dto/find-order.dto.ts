import { IsUUID } from 'class-validator';

export class FindOrderDto {
  @IsUUID()
  id!: string;

  @IsUUID()
  userId!: string;
}
