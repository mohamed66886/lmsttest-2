import {
  Controller,
  Get,
  Post,
  Body,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PaymentInfo } from '../../entities/payment-info.entity';
import { AdminAuthGuard, JwtAuthGuard } from '../../auth/guards';
import { AnyFilesInterceptor } from '@nestjs/platform-express';

@Controller('api/payment_info')
export class PaymentInfoController {
  constructor(
    @InjectRepository(PaymentInfo)
    private paymentInfoRepo: Repository<PaymentInfo>,
  ) {}

  @Get()
  async getPaymentInfo() {
    const infos = await this.paymentInfoRepo.find({ order: { id: 'ASC' }, take: 1 });
    const info = infos[0];
    if (!info) {
      return { name: '', description: '' };
    }
    return info;
  }

  @UseGuards(AdminAuthGuard)
  @Post()
  @UseInterceptors(AnyFilesInterceptor())
  async updatePaymentInfo(@Body() body: any) {
    const infos = await this.paymentInfoRepo.find({ order: { id: 'ASC' }, take: 1 });
    let info = infos[0];
    if (!info) {
      info = this.paymentInfoRepo.create();
    }
    info.name = body.name;
    info.description = body.description;
    await this.paymentInfoRepo.save(info);

    return { message: 'تم التعديل بنجاح', data: info };
  }
}
