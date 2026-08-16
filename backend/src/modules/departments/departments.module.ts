import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Department, Subject } from '../../entities/department.entity';
import { DepartmentsController } from './departments.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Department, Subject])],
  controllers: [DepartmentsController],
  exports: [TypeOrmModule],
})
export class DepartmentsModule {}
