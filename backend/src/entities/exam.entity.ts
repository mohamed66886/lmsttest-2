import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('exams')
export class Exam {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column()
  section_id: number;

  @Column({ default: 'exam' })
  type: string; // 'exam' | 'hm' (homework)

  @Column({ default: 0 })
  duration: number; // in minutes

  @Column({ default: true })
  is_published: boolean;

  @Column({ default: 0 })
  order: number;

  @Column({ nullable: true })
  description: string;

  @Column({ default: false })
  shuffle_questions: boolean;

  @Column({ default: false })
  shuffle_answers: boolean;

  @Column({ default: true })
  show_result: boolean;

  @Column({ default: 1 })
  max_attempts: number;

  @Column({ nullable: true })
  passing_score: number;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;
}
