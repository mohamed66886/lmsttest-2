import { AnyFilesInterceptor } from '@nestjs/platform-express';
import { Controller, Get, Post, Delete, Body, Param, UseGuards, UseInterceptors } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Partition } from '../../entities/partition.entity';
import { AdminAuthGuard } from '../../auth/guards';

@Controller('api/partitions')
export class PartitionsController {
  constructor(
    @InjectRepository(Partition) private partitionRepo: Repository<Partition>,
  ) {}

  @Get()
  async findAll() {
    return this.partitionRepo.find({ order: { order: 'ASC' } });
  }

  @Get(':id')
  async findOne(@Param('id') id: number) {
    return this.partitionRepo.findOne({ where: { id: Number(id) } });
  }

  @UseGuards(AdminAuthGuard)
  @Post()
  @UseInterceptors(AnyFilesInterceptor())
  async create(@Body() body: any) {
    const allowedKeys = this.partitionRepo.metadata.columns.map(c => c.propertyName);
    const createData: any = {};
    for (const key of allowedKeys) {
      if (key in body && body[key] !== undefined && key !== 'id') {
        createData[key] = body[key];
      }
    }
    if (body.partition_name && !createData.name) {
      createData.name = body.partition_name;
    }
    if (createData.year !== undefined) createData.year = Number(createData.year);
    if (createData.division_id !== undefined) createData.division_id = Number(createData.division_id);
    if (createData.exam_id !== undefined) createData.exam_id = Number(createData.exam_id);

    const partition = this.partitionRepo.create(createData);
    await this.partitionRepo.save(partition);
    return { message: 'تم اضافة مجموعة الأسئلة بنجاح', partition, division: partition };
  }

  @UseGuards(AdminAuthGuard)
  @Post(':id')
  @UseInterceptors(AnyFilesInterceptor())
  async update(@Param('id') id: number, @Body() body: any) {
    const allowedKeys = this.partitionRepo.metadata.columns.map(c => c.propertyName);
    const updateData: any = {};
    for (const key of allowedKeys) {
      if (key in body && body[key] !== undefined && key !== 'id') {
        updateData[key] = body[key];
      }
    }
    if (updateData.year !== undefined) updateData.year = Number(updateData.year);
    if (updateData.division_id !== undefined) updateData.division_id = Number(updateData.division_id);
    if (updateData.exam_id !== undefined) updateData.exam_id = Number(updateData.exam_id);

    await this.partitionRepo.update(id, updateData);
    return { message: 'تم تعديل مجموعة الأسئلة بنجاح' };
  }

  @UseGuards(AdminAuthGuard)
  @Delete(':id')
  async remove(@Param('id') id: number) {
    await this.partitionRepo.delete(id);
    return { message: 'تم حذف مجموعة الأسئلة بنجاح' };
  }
}
