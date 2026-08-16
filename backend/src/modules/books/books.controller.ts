import { Controller, Get, Post, Delete, Body, Param, UseGuards, UseInterceptors, UploadedFiles } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Book } from '../../entities/book.entity';
import { AdminAuthGuard } from '../../auth/guards';
import { AnyFilesInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { existsSync, mkdirSync } from 'fs';

@Controller('api/books')
export class BooksController {
  constructor(
    @InjectRepository(Book) private bookRepo: Repository<Book>,
  ) {}

  @Get()
  async findAll() {
    return this.bookRepo.find({ order: { order: 'ASC' } });
  }

  @Get(':id')
  async findOne(@Param('id') id: number) {
    return this.bookRepo.findOne({ where: { id: Number(id) } });
  }

  @UseGuards(AdminAuthGuard)
  @Post()
  @UseInterceptors(
    AnyFilesInterceptor({
      storage: diskStorage({
        destination: (req, file, cb) => {
          const dir = './uploads/books';
          if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
          cb(null, dir);
        },
        filename: (req, file, cb) => {
          const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
          cb(null, `book-${uniqueSuffix}${extname(file.originalname)}`);
        },
      }),
    }),
  )
  async create(@Body() body: any, @UploadedFiles() files: any[]) {
    const file = files?.find(f => f.fieldname === 'source' || f.fieldname === 'file' || f.fieldname === 'book');
    const allowedKeys = this.bookRepo.metadata.columns.map(c => c.propertyName);
    const createData: any = {};

    for (const key of allowedKeys) {
      if (key in body && body[key] !== undefined && key !== 'id') {
        createData[key] = body[key];
      }
    }

    if (file) {
      createData.source = `uploads/books/${file.filename}`;
    }
    if (body.section_id) {
      createData.section_id = Number(body.section_id);
    }

    const book = this.bookRepo.create(createData);
    await this.bookRepo.save(book);
    return { message: 'تم اضافة المذكرة بنجاح', book };
  }

  @UseGuards(AdminAuthGuard)
  @Post(':id')
  @UseInterceptors(
    AnyFilesInterceptor({
      storage: diskStorage({
        destination: (req, file, cb) => {
          const dir = './uploads/books';
          if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
          cb(null, dir);
        },
        filename: (req, file, cb) => {
          const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
          cb(null, `book-${uniqueSuffix}${extname(file.originalname)}`);
        },
      }),
    }),
  )
  async update(@Param('id') id: number, @Body() body: any, @UploadedFiles() files: any[]) {
    const file = files?.find(f => f.fieldname === 'source' || f.fieldname === 'file' || f.fieldname === 'book');
    const allowedKeys = this.bookRepo.metadata.columns.map(c => c.propertyName);
    const updateData: any = {};

    for (const key of allowedKeys) {
      if (key in body && body[key] !== undefined && key !== 'id') {
        updateData[key] = body[key];
      }
    }

    if (file) {
      updateData.source = `uploads/books/${file.filename}`;
    }
    if (body.section_id) {
      updateData.section_id = Number(body.section_id);
    }

    await this.bookRepo.update(id, updateData);
    return { message: 'تم تعديل المذكرة بنجاح' };
  }

  @UseGuards(AdminAuthGuard)
  @Delete(':id')
  async remove(@Param('id') id: number) {
    await this.bookRepo.delete(id);
    return { message: 'تم حذف المذكرة بنجاح' };
  }
}
