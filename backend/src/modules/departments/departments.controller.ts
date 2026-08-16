import { AnyFilesInterceptor } from '@nestjs/platform-express';
import { Controller, Get, Post, Delete, Body, Param, UseGuards, UseInterceptors } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Department, Subject } from '../../entities/department.entity';
import { AdminAuthGuard } from '../../auth/guards';

@Controller('api')
export class DepartmentsController {
  constructor(
    @InjectRepository(Department) private deptRepo: Repository<Department>,
    @InjectRepository(Subject) private subjectRepo: Repository<Subject>,
  ) {}

  // Departments
  @Get('departments')
  async findAllDepartments() {
    return this.deptRepo.find({ order: { order: 'ASC' } });
  }

  @UseGuards(AdminAuthGuard)
  @Post('departments')
  @UseInterceptors(AnyFilesInterceptor())
  async createDepartment(@Body() body: any) {
    const dept = this.deptRepo.create(body);
    await this.deptRepo.save(dept);
    return { message: 'تم اضافة الشعبة بنجاح', dept };
  }

  @UseGuards(AdminAuthGuard)
  @Post('departments/:id')
  @UseInterceptors(AnyFilesInterceptor())
  async updateDepartment(@Param('id') id: number, @Body() body: any) {
    await this.deptRepo.update(id, body);
    return { message: 'تم تعديل الشعبة بنجاح' };
  }

  @UseGuards(AdminAuthGuard)
  @Delete('departments/:id')
  async removeDepartment(@Param('id') id: number) {
    await this.deptRepo.delete(id);
    return { message: 'تم حذف الشعبة بنجاح' };
  }

  // Subjects
  @Get('subjects')
  async findAllSubjects() {
    return this.subjectRepo.find({ order: { order: 'ASC' } });
  }

  @UseGuards(AdminAuthGuard)
  @Post('subjects')
  @UseInterceptors(AnyFilesInterceptor())
  async createSubject(@Body() body: any) {
    const subject = this.subjectRepo.create(body);
    await this.subjectRepo.save(subject);
    return { message: 'تم اضافة المادة بنجاح', subject };
  }

  @UseGuards(AdminAuthGuard)
  @Post('subjects/:id')
  @UseInterceptors(AnyFilesInterceptor())
  async updateSubject(@Param('id') id: number, @Body() body: any) {
    await this.subjectRepo.update(id, body);
    return { message: 'تم تعديل المادة بنجاح' };
  }

  @UseGuards(AdminAuthGuard)
  @Delete('subjects/:id')
  async removeSubject(@Param('id') id: number) {
    await this.subjectRepo.delete(id);
    return { message: 'تم حذف المادة بنجاح' };
  }
}
