import { AnyFilesInterceptor } from '@nestjs/platform-express';
import { Controller, Get, Post, Delete, Body, Param, UseGuards, Req, UseInterceptors } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Exam } from '../../entities/exam.entity';
import { Partition } from '../../entities/partition.entity';
import { Question } from '../../entities/question.entity';
import { ExamResult } from '../../entities/exam-result.entity';
import { AdminAuthGuard, JwtAuthGuard } from '../../auth/guards';

@Controller('api/exams')
export class ExamsController {
  constructor(
    @InjectRepository(Exam) private examRepo: Repository<Exam>,
    @InjectRepository(Partition) private partitionRepo: Repository<Partition>,
    @InjectRepository(Question) private questionRepo: Repository<Question>,
    @InjectRepository(ExamResult) private resultRepo: Repository<ExamResult>,
  ) {}

  @Get()
  async findAll() {
    return this.examRepo.find({ order: { order: 'ASC' } });
  }

  @Get(':id')
  async findOne(@Param('id') id: number) {
    const exam = await this.examRepo.findOne({ where: { id } });
    if (!exam) return { message: 'الامتحان غير موجود' };

    const partitions = await this.partitionRepo.find({
      where: { exam_id: id },
      order: { order: 'ASC' },
    });

    const partitionsWithQuestions = [];
    for (const part of partitions) {
      const questions = await this.questionRepo.find({
        where: { partition_id: part.id },
        order: { order: 'ASC' },
      });
      partitionsWithQuestions.push({
        ...part,
        questions,
      });
    }

    return {
      ...exam,
      partitions: partitionsWithQuestions,
    };
  }

  @UseGuards(JwtAuthGuard)
  @Post(':id/submit')
  @UseInterceptors(AnyFilesInterceptor())
  async submitExam(@Param('id') id: number, @Body() body: any, @Req() req: any) {
    const exam = await this.examRepo.findOne({ where: { id } });
    const userAnswers = body.answers || {};

    const partitions = await this.partitionRepo.find({ where: { exam_id: id } });
    let totalScore = 0;
    let maxScore = 0;

    for (const part of partitions) {
      const questions = await this.questionRepo.find({ where: { partition_id: part.id } });
      for (const q of questions) {
        maxScore += 1;
        if (userAnswers[q.id] !== undefined && Number(userAnswers[q.id]) === q.answer) {
          totalScore += 1;
        }
      }
    }

    const result = this.resultRepo.create({
      user_id: req.user?.id || 1,
      exam_id: id,
      score: totalScore,
      total: maxScore,
      answers: userAnswers,
    });

    await this.resultRepo.save(result);

    return {
      message: 'تم تسليم الامتحان بنجاح',
      score: totalScore,
      total: maxScore,
      result_id: result.id,
    };
  }

  @UseGuards(AdminAuthGuard)
  @Post()
  @UseInterceptors(AnyFilesInterceptor())
  async create(@Body() body: any) {
    const exam = this.examRepo.create(body);
    await this.examRepo.save(exam);
    return { message: 'تم اضافة الامتحان بنجاح', exam };
  }

  @UseGuards(AdminAuthGuard)
  @Post(':id')
  @UseInterceptors(AnyFilesInterceptor())
  async update(@Param('id') id: number, @Body() body: any) {
    await this.examRepo.update(id, body);
    return { message: 'تم تعديل الامتحان بنجاح' };
  }

  @UseGuards(AdminAuthGuard)
  @Delete(':id')
  async remove(@Param('id') id: number) {
    await this.examRepo.delete(id);
    return { message: 'تم حذف الامتحان بنجاح' };
  }
}
