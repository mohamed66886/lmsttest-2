import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('login_tokens')
export class LoginToken {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  user_id: number;

  @Column()
  token: string;

  @Column({ nullable: true })
  device: string;

  @Column({ nullable: true })
  ip: string;

  @Column({ nullable: true })
  browser: string;

  @Column({ nullable: true })
  os: string;

  @CreateDateColumn()
  created_at: Date;
}

@Entity('logout_tokens')
export class LogoutToken {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  user_id: number;

  @Column({ nullable: true })
  login_token_id: number;

  @Column({ nullable: true })
  ip: string;

  @Column({ default: 'user' })
  type: string;

  @CreateDateColumn()
  created_at: Date;
}
