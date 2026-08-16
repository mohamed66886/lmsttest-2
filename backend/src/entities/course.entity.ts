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

@Entity('courses')
export class Course {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column({ nullable: true, type: 'text' })
  description: string;

  @Column({ default: 3 })
  year: number;

  @Column({ nullable: true })
  category_id: number;

  @Column({ default: 0, type: 'float' })
  price: number;

  @Column({ nullable: true })
  picture: string;

  @Column({ default: true })
  is_published: boolean;

  @Column({ default: false })
  is_prepaidable: boolean;

  @Column({ default: 0, type: 'float' })
  total_videos_duration: number;

  @Column({ nullable: true })
  color: string;

  @Column({ default: 0 })
  order: number;

  @Column({ nullable: true })
  teacher_id: number;

  @Column({ nullable: true })
  subject_id: number;

  @Column({ nullable: true })
  division_id: number;

  @Column({ nullable: true })
  subscription_count: number;

  @Column({ default: false })
  is_free_trial: boolean;

  @Column({ nullable: true })
  free_trial_duration: number;

  @Column({ nullable: true })
  renamed_to: string;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;
}
