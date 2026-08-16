import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('videos')
export class Video {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column()
  section_id: number;

  @Column({ nullable: true })
  source: string;

  @Column({ default: 'upload' })
  platform: string;

  @Column({ default: 0, type: 'float' })
  duration: number;

  @Column({ default: 0 })
  order: number;

  @Column({ default: true })
  is_published: boolean;

  @Column({ nullable: true })
  description: string;

  @Column({ default: false })
  has_quiz: boolean;

  @Column({ nullable: true })
  video_id_on_platform: string;

  @Column({ nullable: true })
  vdocipher_otp: string;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;
}
