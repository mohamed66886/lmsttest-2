import { Controller, Get, Post, Delete, Body, Param, UseGuards, UseInterceptors, UploadedFiles } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Video } from '../../entities/video.entity';
import { AdminAuthGuard } from '../../auth/guards';
import { AnyFilesInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { existsSync, mkdirSync } from 'fs';

@Controller('api/videos')
export class VideosController {
  constructor(
    @InjectRepository(Video) private videoRepo: Repository<Video>,
  ) {}

  @Get()
  async findAll() {
    return this.videoRepo.find({ order: { order: 'ASC' } });
  }

  @Get(':id')
  async findOne(@Param('id') id: number) {
    return this.videoRepo.findOne({ where: { id: Number(id) } });
  }

  @UseGuards(AdminAuthGuard)
  @Post()
  @UseInterceptors(
    AnyFilesInterceptor({
      storage: diskStorage({
        destination: (req, file, cb) => {
          const dir = './uploads/videos';
          if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
          cb(null, dir);
        },
        filename: (req, file, cb) => {
          const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
          cb(null, `video-${uniqueSuffix}${extname(file.originalname)}`);
        },
      }),
    }),
  )
  async create(@Body() body: any, @UploadedFiles() files: any[]) {
    const file = files?.find(f => f.fieldname === 'source' || f.fieldname === 'file' || f.fieldname === 'video');
    const allowedKeys = this.videoRepo.metadata.columns.map(c => c.propertyName);
    const createData: any = {};

    for (const key of allowedKeys) {
      if (key in body && body[key] !== undefined && key !== 'id') {
        createData[key] = body[key];
      }
    }

    if (file) {
      createData.source = `uploads/videos/${file.filename}`;
    }

    if (body.have_quiz !== undefined && createData.has_quiz === undefined) {
      createData.has_quiz = body.have_quiz === '1' || body.have_quiz === 1 || body.have_quiz === true;
    }
    if (body.section_id) {
      createData.section_id = Number(body.section_id);
    }
    if (body.duration) {
      createData.duration = Number(body.duration);
    }

    const video = this.videoRepo.create(createData);
    await this.videoRepo.save(video);
    return { message: 'تم اضافة الفيديو بنجاح', video };
  }

  @UseGuards(AdminAuthGuard)
  @Post(':id')
  @UseInterceptors(
    AnyFilesInterceptor({
      storage: diskStorage({
        destination: (req, file, cb) => {
          const dir = './uploads/videos';
          if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
          cb(null, dir);
        },
        filename: (req, file, cb) => {
          const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
          cb(null, `video-${uniqueSuffix}${extname(file.originalname)}`);
        },
      }),
    }),
  )
  async update(@Param('id') id: number, @Body() body: any, @UploadedFiles() files: any[]) {
    const file = files?.find(f => f.fieldname === 'source' || f.fieldname === 'file' || f.fieldname === 'video');
    const allowedKeys = this.videoRepo.metadata.columns.map(c => c.propertyName);
    const updateData: any = {};

    for (const key of allowedKeys) {
      if (key in body && body[key] !== undefined && key !== 'id') {
        updateData[key] = body[key];
      }
    }

    if (file) {
      updateData.source = `uploads/videos/${file.filename}`;
    }

    if (body.have_quiz !== undefined && updateData.has_quiz === undefined) {
      updateData.has_quiz = body.have_quiz === '1' || body.have_quiz === 1 || body.have_quiz === true;
    }
    if (body.section_id) {
      updateData.section_id = Number(body.section_id);
    }
    if (body.duration) {
      updateData.duration = Number(body.duration);
    }

    await this.videoRepo.update(id, updateData);
    return { message: 'تم تعديل الفيديو بنجاح' };
  }

  @UseGuards(AdminAuthGuard)
  @Delete(':id')
  async remove(@Param('id') id: number) {
    await this.videoRepo.delete(id);
    return { message: 'تم حذف الفيديو بنجاح' };
  }
}
