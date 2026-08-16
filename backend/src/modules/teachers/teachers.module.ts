import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Teacher } from '../../entities/teacher.entity';
import { TeachersController } from './teachers.controller';

import { Course } from '../../entities/course.entity';
import { Subscription } from '../../entities/subscription.entity';
import { Invoice } from '../../entities/invoice.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Teacher, Course, Subscription, Invoice])],
  controllers: [TeachersController],
  exports: [TypeOrmModule],
})
export class TeachersModule {}
