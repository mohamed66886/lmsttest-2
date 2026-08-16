import { Controller, Get, Post, Delete, Body, Param, UseGuards, UseInterceptors } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { GlobalNotification } from '../../entities/notification.entity';
import { AdminAuthGuard } from '../../auth/guards';
import { AnyFilesInterceptor } from '@nestjs/platform-express';

@Controller('api')
export class NotificationsController {
  constructor(
    @InjectRepository(GlobalNotification) private notifRepo: Repository<GlobalNotification>,
  ) {}

  @Get('fetch_global_notification')
  async fetchGlobalNotification() {
    const notif = await this.notifRepo.findOne({
      where: { is_published: true },
      order: { created_at: 'DESC' },
    });
    if (!notif) return { notification: null };
    return {
      notification: {
        ...notif,
        name: notif.name || notif.title || 'إشعار المنصة',
        description: notif.description || notif.body || '',
      }
    };
  }

  @Get('notifications/latest/:limit')
  async getLatestNotifications(@Param('limit') limit: string) {
    const take = Math.max(1, Number(limit) || 10);
    const notifs = await this.notifRepo.find({
      where: { is_published: true },
      order: { created_at: 'DESC' },
      take,
    });
    return notifs.map(n => ({
      ...n,
      name: n.name || n.title || 'إشعار',
      description: n.description || n.body || '',
    }));
  }

  @Get('global_notifications')
  async findAll() {
    const notifs = await this.notifRepo.find({ order: { created_at: 'DESC' } });
    return notifs.map(n => ({
      ...n,
      name: n.name || n.title || 'إشعار',
      description: n.description || n.body || '',
    }));
  }

  @UseGuards(AdminAuthGuard)
  @Post('global_notifications')
  @UseInterceptors(AnyFilesInterceptor())
  async create(@Body() body: any) {
    const allowedKeys = this.notifRepo.metadata.columns.map(c => c.propertyName);
    const createData: any = {};
    for (const key of allowedKeys) {
      if (key in body && body[key] !== undefined && key !== 'id') {
        createData[key] = body[key];
      }
    }
    if (createData.name && !createData.title) createData.title = createData.name;
    if (createData.description && !createData.body) createData.body = createData.description;
    const notif = this.notifRepo.create(createData);
    await this.notifRepo.save(notif);
    return { message: 'تم اضافة الإشعار بنجاح', notif };
  }

  @UseGuards(AdminAuthGuard)
  @Post('global_notifications/:id')
  @UseInterceptors(AnyFilesInterceptor())
  async update(@Param('id') id: number, @Body() body: any) {
    const allowedKeys = this.notifRepo.metadata.columns.map(c => c.propertyName);
    const updateData: any = {};
    for (const key of allowedKeys) {
      if (key in body && body[key] !== undefined && key !== 'id') {
        updateData[key] = body[key];
      }
    }
    if (updateData.name && !updateData.title) updateData.title = updateData.name;
    if (updateData.description && !updateData.body) updateData.body = updateData.description;
    if (Object.keys(updateData).length > 0) {
      await this.notifRepo.update(id, updateData);
    }
    return { message: 'تم تعديل الإشعار بنجاح' };
  }

  @UseGuards(AdminAuthGuard)
  @Delete('global_notifications/:id')
  async remove(@Param('id') id: number) {
    await this.notifRepo.delete(id);
    return { message: 'تم حذف الإشعار بنجاح' };
  }
}
