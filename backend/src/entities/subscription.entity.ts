import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('subscriptions')
export class Subscription {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  user_id: number;

  @Column()
  course_id: number;

  @Column({ nullable: true })
  coupon_id: number;

  @Column({ nullable: true })
  admin_id: number;

  @Column({ default: 'active' })
  status: string; // 'active' | 'cancelled' | 'expired'

  @Column({ nullable: true })
  method: string; // 'manual' | 'code' | 'wallet' | 'online'

  @Column({ nullable: true })
  teacher_id: number;

  @Column({ nullable: true })
  subject_id: number;

  @CreateDateColumn()
  created_at: Date;

  @Column({ nullable: true })
  expires_at: Date;
}
