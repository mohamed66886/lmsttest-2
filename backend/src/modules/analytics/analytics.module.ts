import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Visitor, VisitorVisit } from '../../entities/notification.entity';
import { User } from '../../entities/user.entity';
import { Subscription } from '../../entities/subscription.entity';
import { Invoice } from '../../entities/invoice.entity';
import { VideoView } from '../../entities/exam-result.entity';
import { AnalyticsController } from './analytics.controller';
import { StatisticsController } from './statistics.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Visitor,
      VisitorVisit,
      User,
      Subscription,
      Invoice,
      VideoView,
    ]),
  ],
  controllers: [AnalyticsController, StatisticsController],
  exports: [TypeOrmModule],
})
export class AnalyticsModule {}
