import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Course } from '../../entities/course.entity';
import { Category } from '../../entities/category.entity';
import { Subscription } from '../../entities/subscription.entity';
import { Section } from '../../entities/section.entity';
import { Video } from '../../entities/video.entity';
import { Book } from '../../entities/book.entity';
import { Exam } from '../../entities/exam.entity';
import { Partition } from '../../entities/partition.entity';
import { Question } from '../../entities/question.entity';
import { ExamResult, VideoView } from '../../entities/exam-result.entity';
import { Invoice } from '../../entities/invoice.entity';
import { Coupon } from '../../entities/coupon.entity';
import { User } from '../../entities/user.entity';
import { CoursesController } from './courses.controller';
import { FawaterkService } from '../../services/fawaterk.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Course,
      Category,
      Subscription,
      Section,
      Video,
      Book,
      Exam,
      Partition,
      Question,
      ExamResult,
      VideoView,
      Invoice,
      Coupon,
      User,
    ]),
  ],
  controllers: [CoursesController],
  providers: [FawaterkService],
  exports: [FawaterkService],
})
export class CoursesModule {}


