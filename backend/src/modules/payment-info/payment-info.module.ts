import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PaymentInfoController } from './payment-info.controller';
import { PaymentInfo } from '../../entities/payment-info.entity';

@Module({
  imports: [TypeOrmModule.forFeature([PaymentInfo])],
  controllers: [PaymentInfoController],
})
export class PaymentInfoModule {}
