import { AnyFilesInterceptor } from '@nestjs/platform-express';
import { Controller, Get, Post, Delete, Body, Param, UseGuards, UseInterceptors } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Division } from '../../entities/division.entity';
import { AdminAuthGuard } from '../../auth/guards';

@Controller('api/divisions')
export class DivisionsController {
  constructor(
    @InjectRepository(Division) private divisionRepo: Repository<Division>,
  ) {}

  @Get()
  async findAll() {
    return this.divisionRepo.find({ order: { order: 'ASC' } });
  }

  @Get(':id')
  async findOne(@Param('id') id: number) {
    const division = await this.divisionRepo.findOne({ where: { id: Number(id) } });
    if (!division) {
      return { id: Number(id), name: '', year: 3 };
    }
    return division;
  }

  @UseGuards(AdminAuthGuard)
  @Post()
  @UseInterceptors(AnyFilesInterceptor())
  async create(@Body() body: any) {
    const allowedKeys = this.divisionRepo.metadata.columns.map(c => c.propertyName);
    const createData: any = {};
    for (const key of allowedKeys) {
      if (key in body && body[key] !== undefined && key !== 'id') {
        createData[key] = body[key];
      }
    }
    if (body.division_name && !createData.name) {
      createData.name = body.division_name;
    }
    if (createData.year !== undefined) createData.year = Number(createData.year);

    const division = this.divisionRepo.create(createData);
    await this.divisionRepo.save(division);
    return { message: 'تم إضافة القسم بنجاح', division };
  }

  @UseGuards(AdminAuthGuard)
  @Post(':id')
  @UseInterceptors(AnyFilesInterceptor())
  async update(@Param('id') id: number, @Body() body: any) {
    const allowedKeys = this.divisionRepo.metadata.columns.map(c => c.propertyName);
    const updateData: any = {};
    for (const key of allowedKeys) {
      if (key in body && body[key] !== undefined && key !== 'id') {
        updateData[key] = body[key];
      }
    }
    if (Object.keys(updateData).length > 0) {
      await this.divisionRepo.update(id, updateData);
    }
    return { message: 'تم تعديل القسم بنجاح' };
  }

  @UseGuards(AdminAuthGuard)
  @Delete(':id')
  async remove(@Param('id') id: number) {
    await this.divisionRepo.delete(id);
    return { message: 'تم حذف القسم بنجاح' };
  }
}
