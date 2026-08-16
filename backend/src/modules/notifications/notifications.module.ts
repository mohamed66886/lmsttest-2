import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GlobalNotification } from '../../entities/notification.entity';
import { NotificationsController } from './notifications.controller';

@Module({
  imports: [TypeOrmModule.forFeature([GlobalNotification])],
  controllers: [NotificationsController],
  exports: [TypeOrmModule],
})
export class NotificationsModule {}
