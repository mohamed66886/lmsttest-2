import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('exam_results')
export class ExamResult {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  user_id: number;

  @Column()
  exam_id: number;

  @Column({ default: 0 })
  score: number;

  @Column({ default: 0 })
  total: number;

  @Column({ type: 'simple-json', nullable: true })
  answers: any;

  @Column({ default: 'completed' })
  status: string;

  @CreateDateColumn()
  created_at: Date;
}

@Entity('hm_results')
export class HmResult {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  user_id: number;

  @Column()
  video_id: number;

  @Column({ default: 0 })
  score: number;

  @Column({ default: 0 })
  total: number;

  @Column({ type: 'simple-json', nullable: true })
  answers: any;

  @CreateDateColumn()
  created_at: Date;
}

@Entity('video_views')
export class VideoView {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  user_id: number;

  @Column()
  video_id: number;

  @CreateDateColumn()
  created_at: Date;
}
