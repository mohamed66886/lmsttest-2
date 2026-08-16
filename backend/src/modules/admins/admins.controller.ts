import { Controller, Get, Post, Delete, Body, Param, UseGuards, UseInterceptors } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Admin } from '../../entities/admin.entity';
import { AdminAuthGuard } from '../../auth/guards';
import { AnyFilesInterceptor } from '@nestjs/platform-express';
import * as bcrypt from 'bcryptjs';

@Controller('api/admins')
export class AdminsController {
  constructor(
    @InjectRepository(Admin) private adminRepo: Repository<Admin>,
  ) {}

  @UseGuards(AdminAuthGuard)
  @Get()
  async findAll() {
    return this.adminRepo.find({ order: { created_at: 'DESC' } });
  }

  @UseGuards(AdminAuthGuard)
  @Get(':id')
  async findOne(@Param('id') id: number) {
    return this.adminRepo.findOne({ where: { id } });
  }

  @UseGuards(AdminAuthGuard)
  @Post()
  @UseInterceptors(AnyFilesInterceptor())
  async create(@Body() body: any) {
    const data = { ...body };
    if (data.password) {
      data.password = await bcrypt.hash(data.password, 10);
    }
    if (typeof data.allowed_pages === 'string') {
      try {
        data.allowed_pages = JSON.parse(data.allowed_pages);
      } catch (e) {
        data.allowed_pages = data.allowed_pages.split(',');
      }
    }
    const admin = this.adminRepo.create(data);
    await this.adminRepo.save(admin);
    return { message: 'تم إضافة حساب المسؤول بنجاح', admin };
  }

  @UseGuards(AdminAuthGuard)
  @Post(':id')
  @UseInterceptors(AnyFilesInterceptor())
  async update(@Param('id') id: number, @Body() body: any) {
    const data = { ...body };
    if (data.password) {
      data.password = await bcrypt.hash(data.password, 10);
    }
    if (typeof data.allowed_pages === 'string') {
      try {
        data.allowed_pages = JSON.parse(data.allowed_pages);
      } catch (e) {
        data.allowed_pages = data.allowed_pages.split(',');
      }
    }
    await this.adminRepo.update(id, data);
    return { message: 'تم تعديل حساب المسؤول بنجاح' };
  }

  @UseGuards(AdminAuthGuard)
  @Delete(':id')
  async remove(@Param('id') id: number) {
    await this.adminRepo.delete(id);
    return { message: 'تم حذف حساب المسؤول بنجاح' };
  }
}
