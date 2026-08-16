import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('insert_autos')
export class InsertAuto {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ nullable: true })
  batch_id: string;

  @Column({ nullable: true })
  name: string;

  @Column({ unique: true })
  code: string;

  @Column({ default: 'subscription' })
  type: string; // 'subscription' | 'charge' | 'center_to_migrate'

  @Column({ nullable: true })
  course_id: number;

  @Column({ default: false })
  is_used: boolean;

  @Column({ nullable: true })
  user_id: number;

  @Column({ nullable: true })
  value: number;

  @Column({ nullable: true })
  admin_id: number;

  @CreateDateColumn()
  created_at: Date;

  @Column({ nullable: true })
  used_at: Date;
}
