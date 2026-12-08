import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('payments')
export class Payment {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  // unique: one payment per order, even if the same event is delivered twice.
  @Column({ name: 'order_id', type: 'uuid', unique: true })
  orderId!: string;

  @Column({ name: 'user_id', type: 'uuid' })
  userId!: string;

  @Column({
    type: 'numeric',
    precision: 12,
    scale: 2,
    transformer: { to: (v: number) => v, from: (v: string) => Number(v) },
  })
  amount!: number;

  @Column({ type: 'varchar', length: 20, default: 'PAID' })
  status!: 'PAID' | 'FAILED';

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}
