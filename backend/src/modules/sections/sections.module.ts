import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Section } from '../../entities/section.entity';
import { Video } from '../../entities/video.entity';
import { Book } from '../../entities/book.entity';
import { Exam } from '../../entities/exam.entity';
import { Partition } from '../../entities/partition.entity';
import { Question } from '../../entities/question.entity';
import { SectionsController } from './sections.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Section, Video, Book, Exam, Partition, Question])],
  controllers: [SectionsController],
  exports: [TypeOrmModule],
})
export class SectionsModule {}
