import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('wallet_records')
export class WalletRecord {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  user_id: number;

  @Column({ type: 'float' })
  amount: number;

  @Column({ default: 'charge' })
  type: string; // 'charge' | 'deduct' | 'manual_charge'

  @Column({ nullable: true })
  description: string;

  @Column({ nullable: true })
  admin_id: number;

  @CreateDateColumn()
  created_at: Date;
}

@Entity('prepaid_courses')
export class PrepaidCourse {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  user_id: number;

  @Column()
  course_id: number;

  @CreateDateColumn()
  created_at: Date;
}
