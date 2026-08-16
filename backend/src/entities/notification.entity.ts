import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('global_notifications')
export class GlobalNotification {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ nullable: true })
  name: string;

  @Column({ nullable: true })
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'text', nullable: true })
  body: string;

  @Column({ nullable: true })
  picture: string;

  @Column({ nullable: true })
  link: string;

  @Column({ default: true })
  is_published: boolean;

  @Column({ nullable: true })
  year: number;

  @CreateDateColumn()
  created_at: Date;
}

@Entity('visitors')
export class Visitor {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ nullable: true })
  uid: string;

  @Column({ nullable: true })
  referrer: string;

  @Column({ nullable: true })
  fbclid: string;

  @Column({ nullable: true })
  user_id: number;

  @CreateDateColumn()
  created_at: Date;
}

@Entity('visitor_visits')
export class VisitorVisit {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  visitor_id: number;

  @Column({ nullable: true })
  full_url: string;

  @Column({ nullable: true })
  is_admin: boolean;

  @CreateDateColumn()
  created_at: Date;
}

@Entity('account_creation_requests')
export class AccountCreationRequest {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ default: 'pending' })
  status: string; // 'pending' | 'approved' | 'rejected'

  @Column({ type: 'simple-json', nullable: true })
  user_data: any;

  @Column({ nullable: true })
  user_id: number;

  @Column({ nullable: true })
  admin_id: number;

  @CreateDateColumn()
  created_at: Date;
}
