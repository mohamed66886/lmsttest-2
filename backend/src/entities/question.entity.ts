import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('questions')
export class Question {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'text' })
  question: string;

  @Column()
  partition_id: number;

  @Column({ default: 0 })
  answer: number; // index of correct answer (0-based)

  @Column({ type: 'simple-json', nullable: true })
  options: string[]; // array of option texts

  @Column({ nullable: true })
  picture: string;

  @Column({ default: 0 })
  order: number;

  @Column({ default: 'high' })
  level: string;

  @Column({ default: false })
  shuffle_answers: boolean;

  @Column({ nullable: true, type: 'text' })
  explanation: string;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;
}
