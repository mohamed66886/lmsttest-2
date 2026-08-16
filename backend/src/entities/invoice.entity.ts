import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('invoices')
export class Invoice {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  user_id: number;

  @Column({ nullable: true })
  subscription_id: number;

  @Column({ type: 'float', default: 0 })
  amount: number;

  @Column({ default: 'pending' })
  status: string; // 'pending' | 'paid' | 'rejected'

  @Column({ nullable: true })
  picture: string; // receipt image

  @Column({ nullable: true })
  course_id: number;

  @Column({ nullable: true })
  admin_id: number;

  @Column({ nullable: true })
  notes: string;

  @Column({ nullable: true })
  method: string;

  @Column({ nullable: true })
  invoice_id: number;

  @Column({ nullable: true })
  invoice_key: string;

  @Column({ default: 'fawaterk' })
  invoice_provider: string;

  @Column({ nullable: true })
  reference_number: string;

  @Column({ nullable: true })
  url: string;

  @CreateDateColumn()
  created_at: Date;
}

