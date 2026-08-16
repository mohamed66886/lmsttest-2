import { Controller, Get, Post, Delete, Body, Param, UseGuards, UseInterceptors, UploadedFiles, HttpException, HttpStatus } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Question } from '../../entities/question.entity';
import { AdminAuthGuard } from '../../auth/guards';
import { AnyFilesInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { existsSync, mkdirSync } from 'fs';

@Controller('api/questions')
export class QuestionsController {
  constructor(
    @InjectRepository(Question) private questionRepo: Repository<Question>,
  ) {}

  @Get()
  async findAll() {
    return this.questionRepo.find({ order: { order: 'ASC' } });
  }

  @Get(':id')
  async findOne(@Param('id') id: number) {
    const q = await this.questionRepo.findOne({ where: { id: Number(id) } });
    if (!q) return null;
    let opts = [];
    const rawOptions: any = q.options;
    if (Array.isArray(rawOptions)) {
      opts = rawOptions;
    } else if (typeof rawOptions === 'string') {
      try { opts = JSON.parse(rawOptions); } catch (e) { opts = rawOptions.split(','); }
    }
    return {
      ...q,
      title: q.question,
      answer_1: opts[0] || '',
      answer_2: opts[1] || '',
      answer_3: opts[2] || '',
      answer_4: opts[3] || '',
      correct_answer: (q.answer !== undefined ? q.answer + 1 : 1),
      have_picture: q.picture ? 1 : 0,
    };
  }

  @UseGuards(AdminAuthGuard)
  @Post('insert_auto')
  @UseInterceptors(AnyFilesInterceptor())
  async insertAuto(@Body() body: any) {
    const questionsRaw = String(body.questions || '').trim();
    if (!questionsRaw) {
      throw new HttpException('يرجى إدخال نص الأسئلة', HttpStatus.BAD_REQUEST);
    }

    const partitionId = Number(body.partition_id) || 1;
    const level = body.level || 'high';
    const shuffleAnswers = body.shuffle_answers === '1' || body.shuffle_answers === 1 || body.shuffle_answers === true;

    // Split blocks by '@'
    const rawBlocks = questionsRaw.split('@').map(b => b.trim()).filter(Boolean);
    const createdQuestions = [];

    for (let i = 0; i < rawBlocks.length; i++) {
      const block = rawBlocks[i];
      const lines = block.split('\n').map(l => l.trim()).filter(Boolean);
      if (lines.length === 0) continue;

      let questionTitle = '';
      const options: string[] = [];
      let correctAnswerIndex = 0;

      for (let j = 0; j < lines.length; j++) {
        const line = lines[j];
        if (line.startsWith('##')) {
          const opt = line.replace(/^##\s*/, '').trim();
          correctAnswerIndex = options.length;
          options.push(opt);
        } else if (line.startsWith('#')) {
          const opt = line.replace(/^#\s*/, '').trim();
          options.push(opt);
        } else {
          if (!questionTitle) {
            questionTitle = line;
          } else {
            questionTitle += ' ' + line;
          }
        }
      }

      if (questionTitle && options.length > 0) {
        const q = this.questionRepo.create({
          question: questionTitle,
          options,
          answer: correctAnswerIndex,
          partition_id: partitionId,
          level,
          shuffle_answers: shuffleAnswers,
          order: i,
        });
        await this.questionRepo.save(q);
        createdQuestions.push(q);
      }
    }

    return {
      message: `تم إضافة ${createdQuestions.length} سؤال بنجاح`,
      count: createdQuestions.length,
      questions: createdQuestions,
    };
  }

  @UseGuards(AdminAuthGuard)
  @Post()
  @UseInterceptors(
    AnyFilesInterceptor({
      storage: diskStorage({
        destination: (req, file, cb) => {
          const dir = './uploads/questions';
          if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
          cb(null, dir);
        },
        filename: (req, file, cb) => {
          const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
          cb(null, `q-${uniqueSuffix}${extname(file.originalname)}`);
        },
      }),
    }),
  )
  async create(@Body() body: any, @UploadedFiles() files: any[]) {
    const file = files?.find(f => f.fieldname === 'picture' || f.fieldname === 'image');
    const data = { ...body };

    if (file) {
      data.picture = `uploads/questions/${file.filename}`;
    }

    const questionText = data.question || data.title || data.name || '';
    let options: string[] = [];
    if (data.options) {
      if (Array.isArray(data.options)) {
        options = data.options;
      } else if (typeof data.options === 'string') {
        try { options = JSON.parse(data.options); } catch (e) { options = data.options.split(','); }
      }
    } else if (data.answer_1 !== undefined || data.answer_2 !== undefined) {
      options = [
        data.answer_1 || '',
        data.answer_2 || '',
        data.answer_3 || '',
        data.answer_4 || '',
      ].filter(Boolean);
    }

    let answerIndex = 0;
    if (data.correct_answer !== undefined) {
      const parsed = Number(data.correct_answer);
      answerIndex = parsed >= 1 ? parsed - 1 : parsed;
    } else if (data.answer !== undefined) {
      answerIndex = Number(data.answer);
    }

    const createData: any = {
      question: questionText,
      options,
      answer: answerIndex,
      partition_id: Number(data.partition_id) || 1,
      picture: data.picture || null,
      order: Number(data.order) || 0,
      level: data.level || 'high',
      shuffle_answers: data.shuffle_answers === '1' || data.shuffle_answers === 1 || data.shuffle_answers === true,
      explanation: data.explanation || null,
    };

    const question = this.questionRepo.create(createData);
    await this.questionRepo.save(question);
    return { message: 'تم اضافة السؤال بنجاح', question };
  }

  @UseGuards(AdminAuthGuard)
  @Post(':id')
  @UseInterceptors(
    AnyFilesInterceptor({
      storage: diskStorage({
        destination: (req, file, cb) => {
          const dir = './uploads/questions';
          if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
          cb(null, dir);
        },
        filename: (req, file, cb) => {
          const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
          cb(null, `q-${uniqueSuffix}${extname(file.originalname)}`);
        },
      }),
    }),
  )
  async update(@Param('id') id: number, @Body() body: any, @UploadedFiles() files: any[]) {
    const file = files?.find(f => f.fieldname === 'picture' || f.fieldname === 'image');
    const data = { ...body };

    const updateData: any = {};

    if (file) {
      updateData.picture = `uploads/questions/${file.filename}`;
    }

    if (data.question || data.title) {
      updateData.question = data.question || data.title;
    }

    if (data.options) {
      if (Array.isArray(data.options)) {
        updateData.options = data.options;
      } else if (typeof data.options === 'string') {
        try { updateData.options = JSON.parse(data.options); } catch (e) { updateData.options = data.options.split(','); }
      }
    } else if (data.answer_1 !== undefined || data.answer_2 !== undefined) {
      updateData.options = [
        data.answer_1 || '',
        data.answer_2 || '',
        data.answer_3 || '',
        data.answer_4 || '',
      ].filter(Boolean);
    }

    if (data.correct_answer !== undefined) {
      const parsed = Number(data.correct_answer);
      updateData.answer = parsed >= 1 ? parsed - 1 : parsed;
    } else if (data.answer !== undefined) {
      updateData.answer = Number(data.answer);
    }

    if (data.partition_id !== undefined) updateData.partition_id = Number(data.partition_id);
    if (data.order !== undefined) updateData.order = Number(data.order);
    if (data.level !== undefined) updateData.level = data.level;
    if (data.shuffle_answers !== undefined) {
      updateData.shuffle_answers = data.shuffle_answers === '1' || data.shuffle_answers === 1 || data.shuffle_answers === true;
    }
    if (data.explanation !== undefined) updateData.explanation = data.explanation;

    if (Object.keys(updateData).length > 0) {
      await this.questionRepo.update(id, updateData);
    }
    return { message: 'تم تعديل السؤال بنجاح' };
  }

  @UseGuards(AdminAuthGuard)
  @Delete(':id')
  async remove(@Param('id') id: number) {
    await this.questionRepo.delete(id);
    return { message: 'تم حذف السؤال بنجاح' };
  }
}
