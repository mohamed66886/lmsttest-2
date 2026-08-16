import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity('governments')
export class Government {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;
}
