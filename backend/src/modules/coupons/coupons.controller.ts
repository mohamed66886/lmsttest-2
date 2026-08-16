import { AnyFilesInterceptor } from '@nestjs/platform-express';
import { Controller, Get, Post, Delete, Body, Param, UseGuards, UseInterceptors } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Coupon } from '../../entities/coupon.entity';
import { AdminAuthGuard } from '../../auth/guards';

@Controller('api/coupons')
export class CouponsController {
  constructor(
    @InjectRepository(Coupon) private couponRepo: Repository<Coupon>,
  ) {}

  @Get()
  async findAll() {
    return this.couponRepo.find({ order: { created_at: 'DESC' } });
  }

  @UseGuards(AdminAuthGuard)
  @Post()
  @UseInterceptors(AnyFilesInterceptor())
  async create(@Body() body: any) {
    const coupon = this.couponRepo.create(body);
    await this.couponRepo.save(coupon);
    return { message: 'تم اضافة الكوبون بنجاح', coupon };
  }

  @UseGuards(AdminAuthGuard)
  @Post(':id')
  @UseInterceptors(AnyFilesInterceptor())
  async update(@Param('id') id: number, @Body() body: any) {
    await this.couponRepo.update(id, body);
    return { message: 'تم تعديل الكوبون بنجاح' };
  }

  @UseGuards(AdminAuthGuard)
  @Delete(':id')
  async remove(@Param('id') id: number) {
    await this.couponRepo.delete(id);
    return { message: 'تم حذف الكوبون بنجاح' };
  }
}
