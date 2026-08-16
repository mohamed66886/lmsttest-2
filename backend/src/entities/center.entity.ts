import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity('centers')
export class Center {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column({ nullable: true })
  address: string;

  @Column({ nullable: true })
  phone: string;
}
