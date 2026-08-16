import { AnyFilesInterceptor } from '@nestjs/platform-express';
import { Controller, Get, Post, Delete, Body, Param, UseGuards, UseInterceptors, HttpException, HttpStatus } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Section } from '../../entities/section.entity';
import { Video } from '../../entities/video.entity';
import { Book } from '../../entities/book.entity';
import { Exam } from '../../entities/exam.entity';
import { Partition } from '../../entities/partition.entity';
import { Question } from '../../entities/question.entity';
import { AdminAuthGuard } from '../../auth/guards';

@Controller('api/sections')
export class SectionsController {
  constructor(
    @InjectRepository(Section) private sectionRepo: Repository<Section>,
    @InjectRepository(Video) private videoRepo: Repository<Video>,
    @InjectRepository(Book) private bookRepo: Repository<Book>,
    @InjectRepository(Exam) private examRepo: Repository<Exam>,
    @InjectRepository(Partition) private partitionRepo: Repository<Partition>,
    @InjectRepository(Question) private questionRepo: Repository<Question>,
  ) {}

  @Get()
  async findAll() {
    return this.sectionRepo.find({ order: { order: 'ASC' } });
  }

  @Get('course/:courseId')
  async findByCourse(@Param('courseId') courseId: number) {
    return this.sectionRepo.find({
      where: { course_id: courseId },
      order: { order: 'ASC' },
    });
  }

  @UseGuards(AdminAuthGuard)
  @Post(':id/duplicate')
  @UseInterceptors(AnyFilesInterceptor())
  async duplicate(@Param('id') id: number, @Body() body: any) {
    const toCourseId = body.to_course_id;
    if (!toCourseId) {
      throw new HttpException('يجب تحديد الكورس المراد النسخ إليه', HttpStatus.BAD_REQUEST);
    }

    const sourceSection = await this.sectionRepo.findOne({ where: { id: Number(id) } });
    if (!sourceSection) {
      throw new HttpException('لم يتم العثور على المجموعة', HttpStatus.NOT_FOUND);
    }

    const count = await this.sectionRepo.count({ where: { course_id: Number(toCourseId) } });

    const newSection = this.sectionRepo.create({
      name: sourceSection.name,
      description: sourceSection.description,
      course_id: Number(toCourseId),
      order: count,
      is_published: sourceSection.is_published,
    });
    await this.sectionRepo.save(newSection);

    // Duplicate videos
    const videos = await this.videoRepo.find({ where: { section_id: sourceSection.id } });
    for (const v of videos) {
      const newV = this.videoRepo.create({
        name: v.name,
        section_id: newSection.id,
        source: v.source,
        platform: v.platform,
        duration: v.duration,
        order: v.order,
        is_published: v.is_published,
        description: v.description,
        has_quiz: v.has_quiz,
        video_id_on_platform: v.video_id_on_platform,
        vdocipher_otp: v.vdocipher_otp,
      });
      await this.videoRepo.save(newV);
    }

    // Duplicate books
    const books = await this.bookRepo.find({ where: { section_id: sourceSection.id } });
    for (const b of books) {
      const newB = this.bookRepo.create({
        name: b.name,
        section_id: newSection.id,
        source: b.source,
        description: b.description,
        order: b.order,
        is_published: b.is_published,
      });
      await this.bookRepo.save(newB);
    }

    // Duplicate exams & partitions/questions
    const exams = await this.examRepo.find({ where: { section_id: sourceSection.id } });
    for (const e of exams) {
      const newE = this.examRepo.create({
        name: e.name,
        section_id: newSection.id,
        type: e.type,
        duration: e.duration,
        is_published: e.is_published,
        order: e.order,
        description: e.description,
        shuffle_questions: e.shuffle_questions,
        shuffle_answers: e.shuffle_answers,
        show_result: e.show_result,
        max_attempts: e.max_attempts,
        passing_score: e.passing_score,
      });
      await this.examRepo.save(newE);

      const partitions = await this.partitionRepo.find({ where: { exam_id: e.id } });
      for (const p of partitions) {
        const newP = this.partitionRepo.create({
          name: p.name,
          exam_id: newE.id,
          order: p.order,
        });
        await this.partitionRepo.save(newP);

        const questions = await this.questionRepo.find({ where: { partition_id: p.id } });
        for (const q of questions) {
          const newQ = this.questionRepo.create({
            question: q.question,
            partition_id: newP.id,
            answer: q.answer,
            options: q.options,
            picture: q.picture,
            order: q.order,
            explanation: q.explanation,
          });
          await this.questionRepo.save(newQ);
        }
      }
    }

    return { message: 'تم نسخ ونقل المجموعة ومحتوياتها بنجاح', section: newSection };
  }

  @UseGuards(AdminAuthGuard)
  @Post()
  @UseInterceptors(AnyFilesInterceptor())
  async create(@Body() body: any) {
    const section = this.sectionRepo.create(body);
    await this.sectionRepo.save(section);
    return { message: 'تم اضافة المجموعة بنجاح', section };
  }

  @UseGuards(AdminAuthGuard)
  @Post(':id')
  @UseInterceptors(AnyFilesInterceptor())
  async update(@Param('id') id: number, @Body() body: any) {
    await this.sectionRepo.update(id, body);
    return { message: 'تم تعديل المجموعة بنجاح' };
  }

  @UseGuards(AdminAuthGuard)
  @Delete(':id')
  async remove(@Param('id') id: number) {
    await this.sectionRepo.delete(id);
    return { message: 'تم حذف المجموعة بنجاح' };
  }
}
