import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Invoice } from '../../entities/invoice.entity';
import { Subscription } from '../../entities/subscription.entity';
import { Course } from '../../entities/course.entity';
import { InvoicesController } from './invoices.controller';
import { WebhooksController } from './webhooks.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Invoice, Subscription, Course])],
  controllers: [InvoicesController, WebhooksController],
  exports: [TypeOrmModule],
})
export class InvoicesModule {}


