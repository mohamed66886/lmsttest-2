import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ nullable: true })
  first_name: string;

  @Column({ nullable: true })
  second_name: string;

  @Column({ nullable: true })
  third_name: string;

  @Column({ nullable: true })
  last_name: string;

  @Column({ nullable: true })
  full_name: string;

  @Column({ nullable: true })
  gender: string;

  @Column({ nullable: true })
  education_type: string;

  @Column({ nullable: true, unique: true })
  national_id: string;

  @Column({ nullable: true })
  birth_certificate_url: string;

  @Column({ unique: true })
  phone: string;

  @Column({ nullable: true })
  father_phone: string;

  @Column({ nullable: true, unique: true })
  email: string;

  @Column()
  password: string;

  @Column({ nullable: true })
  government_id: number;

  @Column({ default: 3 })
  year: number;

  @Column({ nullable: true })
  creation_method: string;

  @Column({ nullable: true })
  insert_auto_type: string;

  @Column({ default: false })
  is_center: boolean;

  @Column({ nullable: true })
  center_id: number;

  @Column({ nullable: true })
  custom_exam_limit: number;

  @Column({ nullable: true })
  custom_video_limit: number;

  @Column({ nullable: true })
  admin_user_id: number;

  @Column({ default: 0 })
  password_reset_count: number;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;
}
