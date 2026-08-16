import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '../../entities/user.entity';
import { Subscription } from '../../entities/subscription.entity';
import { ExamResult, VideoView } from '../../entities/exam-result.entity';
import { LoginToken, LogoutToken } from '../../entities/login-token.entity';
import { Invoice } from '../../entities/invoice.entity';
import { Exam } from '../../entities/exam.entity';
import { Course } from '../../entities/course.entity';
import { Section } from '../../entities/section.entity';
import { Video } from '../../entities/video.entity';
import { Book } from '../../entities/book.entity';
import { UsersController } from './users.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      User,
      Subscription,
      ExamResult,
      VideoView,
      LoginToken,
      LogoutToken,
      Invoice,
      Exam,
      Course,
      Section,
      Video,
      Book,
    ]),
  ],
  controllers: [UsersController],
  exports: [TypeOrmModule],
})
export class UsersModule {}
