import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Exam } from '../../entities/exam.entity';
import { Partition } from '../../entities/partition.entity';
import { Question } from '../../entities/question.entity';
import { ExamResult } from '../../entities/exam-result.entity';
import { ExamsController } from './exams.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([Exam, Partition, Question, ExamResult]),
  ],
  controllers: [ExamsController],
  exports: [TypeOrmModule],
})
export class ExamsModule {}
