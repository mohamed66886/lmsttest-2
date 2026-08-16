import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('coupons')
export class Coupon {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true })
  code: string;

  @Column({ type: 'float', default: 0 })
  discount: number;

  @Column({ default: 1 })
  max_uses: number;

  @Column({ default: 0 })
  current_uses: number;

  @Column({ nullable: true })
  expires_at: Date;

  @Column({ nullable: true })
  course_id: number;

  @Column({ default: true })
  is_active: boolean;

  @Column({ default: 'percentage' })
  type: string; // 'percentage' | 'fixed'

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;
}
