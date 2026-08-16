import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity('payment_info')
export class PaymentInfo {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ nullable: true })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string;
}
