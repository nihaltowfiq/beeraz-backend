import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

export type OrderStatus = 'PENDING' | 'PAID';

// Postgres `numeric` comes back as a string; convert it to a number.
const decimal = { to: (v: number) => v, from: (v: string) => Number(v) };

@Entity('orders')
export class Order {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'user_id', type: 'uuid' })
  userId!: string;

  @Column({ name: 'product_id', type: 'uuid' })
  productId!: string;

  // We COPY the product name/price into the order. Prices change later, an old order must not.
  @Column({ name: 'product_name', type: 'varchar', length: 150 })
  productName!: string;

  @Column({ name: 'unit_price', type: 'numeric', precision: 12, scale: 2, transformer: decimal })
  unitPrice!: number;

  @Column({ type: 'int' })
  quantity!: number;

  @Column({ type: 'numeric', precision: 12, scale: 2, transformer: decimal })
  total!: number;

  @Column({ type: 'varchar', length: 20, default: 'PENDING' })
  status!: OrderStatus;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}
