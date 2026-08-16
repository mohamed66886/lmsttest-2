import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Subscription } from '../../entities/subscription.entity';
import { Course } from '../../entities/course.entity';
import { User } from '../../entities/user.entity';
import { SubscriptionsController } from './subscriptions.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Subscription, Course, User])],
  controllers: [SubscriptionsController],
  exports: [TypeOrmModule],
})
export class SubscriptionsModule {}

