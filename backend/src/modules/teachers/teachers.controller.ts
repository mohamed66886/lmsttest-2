import { AnyFilesInterceptor } from '@nestjs/platform-express';
import { Controller, Get, Post, Delete, Body, Param, UseGuards, UseInterceptors, UploadedFiles, Query } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Teacher } from '../../entities/teacher.entity';
import { AdminAuthGuard } from '../../auth/guards';
import * as bcrypt from 'bcryptjs';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { existsSync, mkdirSync } from 'fs';

@Controller('api')
export class TeachersController {
  constructor(
    @InjectRepository(Teacher) private teacherRepo: Repository<Teacher>,
  ) {}

  @Get('teachers')
  async findAll() {
    return this.teacherRepo.find();
  }

  @Get('user/teachers/:id')
  async findOne(@Param('id') id: number) {
    return this.teacherRepo.findOne({ where: { id } });
  }

  @UseGuards(AdminAuthGuard)
  @Post('teachers')
  @UseInterceptors(
    AnyFilesInterceptor({
      storage: diskStorage({
        destination: (req, file, cb) => {
          const dir = './uploads/teachers';
          if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
          cb(null, dir);
        },
        filename: (req, file, cb) => {
          const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
          cb(null, `teacher-${uniqueSuffix}${extname(file.originalname)}`);
        },
      }),
    }),
  )
  async create(@Body() body: any, @UploadedFiles() files: any[]) {
    const file = files?.find(f => f.fieldname === 'picture' || f.fieldname === 'image');
    const data = { ...body };
    if (file) {
      data.picture = `uploads/teachers/${file.filename}`;
    }
    if (data.password) {
      data.password = await bcrypt.hash(data.password, 10);
    }
    const allowedKeys = this.teacherRepo.metadata.columns.map(c => c.propertyName);
    const createData: any = {};
    for (const key of allowedKeys) {
      if (key in data && data[key] !== undefined && key !== 'id') {
        createData[key] = data[key];
      }
    }
    const teacher = this.teacherRepo.create(createData);
    await this.teacherRepo.save(teacher);
    return { message: 'تم اضافة المدرس بنجاح', teacher };
  }

  @UseGuards(AdminAuthGuard)
  @Post('teachers/:id')
  @UseInterceptors(
    AnyFilesInterceptor({
      storage: diskStorage({
        destination: (req, file, cb) => {
          const dir = './uploads/teachers';
          if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
          cb(null, dir);
        },
        filename: (req, file, cb) => {
          const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
          cb(null, `teacher-${uniqueSuffix}${extname(file.originalname)}`);
        },
      }),
    }),
  )
  async update(@Param('id') id: number, @Body() body: any, @UploadedFiles() files: any[]) {
    const file = files?.find(f => f.fieldname === 'picture' || f.fieldname === 'image');
    const data = { ...body };
    if (file) {
      data.picture = `uploads/teachers/${file.filename}`;
    }
    if (data.password) {
      data.password = await bcrypt.hash(data.password, 10);
    }
    const allowedKeys = this.teacherRepo.metadata.columns.map(c => c.propertyName);
    const updateData: any = {};
    for (const key of allowedKeys) {
      if (key in data && data[key] !== undefined && key !== 'id') {
        updateData[key] = data[key];
      }
    }
    if (Object.keys(updateData).length > 0) {
      await this.teacherRepo.update(id, updateData);
    }
    return { message: 'تم تعديل المدرس بنجاح' };
  }

  @UseGuards(AdminAuthGuard)
  @Delete('teachers/:id')
  async remove(@Param('id') id: number) {
    await this.teacherRepo.delete(id);
    return { message: 'تم حذف المدرس بنجاح' };
  }

  // Teacher-specific endpoints
  @Get('teachers/:id/not_renamed_only')
  async getTeacherCoursesNotRenamed(@Param('id') id: number) {
    const coursesRepo = this.teacherRepo.manager.getRepository('Course');
    return coursesRepo.find({ where: { teacher_id: id, renamed_to: null, is_published: true } });
  }

  @Get('teachers/:id/renamed_only')
  async getTeacherCoursesRenamed(@Param('id') id: number) {
    const coursesRepo = this.teacherRepo.manager.getRepository('Course');
    const courses = await coursesRepo.find({ where: { teacher_id: id, is_published: true } });
    return courses.filter((c: any) => c.renamed_to !== null && c.renamed_to !== '');
  }

  @Get('teachers/:id/courses/options')
  async getTeacherCoursesOptions(@Param('id') id: number) {
    const coursesRepo = this.teacherRepo.manager.getRepository('Course');
    const courses = await coursesRepo.find({ where: { teacher_id: id } });
    return courses.map((item: any) => ({
      value: item.id,
      text: item.name || item.title || `Course ID ${item.id}`,
    }));
  }

  @Get('teachers/:id/years/:year/courses/options')
  async getTeacherYearCoursesOptions(@Param('id') id: number, @Param('year') year: number) {
    const coursesRepo = this.teacherRepo.manager.getRepository('Course');
    const courses = await coursesRepo.find({ where: { teacher_id: id, year } });
    return courses.map((item: any) => ({
      value: item.id,
      text: item.name || item.title || `Course ID ${item.id}`,
    }));
  }

  @Get('teachers/:id/invoices/paginate')
  async getTeacherInvoicesPaginate(@Param('id') id: number, @Query() query: any) {
    const page = Math.max(1, Number(query.page) || 1);
    const perPage = Math.max(1, Number(query.per_page) || 10);
    const skip = (page - 1) * perPage;
    const sort = query.sort && query.sort !== 'undefined' ? query.sort : 'id';
    const order = (query.order || 'desc').toUpperCase() as 'ASC' | 'DESC';

    const coursesRepo = this.teacherRepo.manager.getRepository('Course');
    const courses = await coursesRepo.find({ where: { teacher_id: id }, select: ['id'] });
    const courseIds = courses.map((c) => c.id);

    if (courseIds.length === 0) {
      return { data: [], total: 0, current_page: page, last_page: 1, per_page: perPage };
    }

    const invoicesRepo = this.teacherRepo.manager.getRepository('Invoice');
    const [data, total] = await invoicesRepo.createQueryBuilder('invoice')
      .where('invoice.course_id IN (:...courseIds)', { courseIds })
      .orderBy(`invoice.${sort}`, order)
      .skip(skip)
      .take(perPage)
      .getManyAndCount();

    return {
      data,
      total,
      current_page: page,
      last_page: Math.ceil(total / perPage) || 1,
      per_page: perPage,
    };
  }

  @Get('teachers/:id/subscriptions/paginate')
  async getTeacherSubscriptionsPaginate(@Param('id') id: number, @Query() query: any) {
    const page = Math.max(1, Number(query.page) || 1);
    const perPage = Math.max(1, Number(query.per_page) || 10);
    const skip = (page - 1) * perPage;
    const sort = query.sort && query.sort !== 'undefined' ? query.sort : 'id';
    const order = (query.order || 'desc').toUpperCase() as 'ASC' | 'DESC';

    const subRepo = this.teacherRepo.manager.getRepository('Subscription');
    const [data, total] = await subRepo.findAndCount({
      where: { teacher_id: id },
      order: { [sort]: order } as any,
      skip,
      take: perPage,
    });

    return {
      data,
      total,
      current_page: page,
      last_page: Math.ceil(total / perPage) || 1,
      per_page: perPage,
    };
  }
}
