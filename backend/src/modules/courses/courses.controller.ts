import {
  Controller, Get, Post, Delete, Body, Param, UseGuards, Req,
  UseInterceptors, UploadedFile, UploadedFiles, Query, HttpException, HttpStatus
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In, Like } from 'typeorm';
import { Course } from '../../entities/course.entity';
import { Category } from '../../entities/category.entity';
import { Subscription } from '../../entities/subscription.entity';
import { Section } from '../../entities/section.entity';
import { Video } from '../../entities/video.entity';
import { Book } from '../../entities/book.entity';
import { Exam } from '../../entities/exam.entity';
import { Partition } from '../../entities/partition.entity';
import { Question } from '../../entities/question.entity';
import { ExamResult, VideoView } from '../../entities/exam-result.entity';
import { Invoice } from '../../entities/invoice.entity';
import { Coupon } from '../../entities/coupon.entity';
import { User } from '../../entities/user.entity';
import { FawaterkService } from '../../services/fawaterk.service';
import { AdminAuthGuard, JwtAuthGuard } from '../../auth/guards';
import { AnyFilesInterceptor, FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { existsSync, mkdirSync } from 'fs';

@Controller('api')
export class CoursesController {
  constructor(
    @InjectRepository(Course) private courseRepo: Repository<Course>,
    @InjectRepository(Category) private categoryRepo: Repository<Category>,
    @InjectRepository(Subscription) private subRepo: Repository<Subscription>,
    @InjectRepository(Section) private sectionRepo: Repository<Section>,
    @InjectRepository(Video) private videoRepo: Repository<Video>,
    @InjectRepository(Book) private bookRepo: Repository<Book>,
    @InjectRepository(Exam) private examRepo: Repository<Exam>,
    @InjectRepository(Partition) private partitionRepo: Repository<Partition>,
    @InjectRepository(Question) private questionRepo: Repository<Question>,
    @InjectRepository(ExamResult) private examResultRepo: Repository<ExamResult>,
    @InjectRepository(VideoView) private videoViewRepo: Repository<VideoView>,
    @InjectRepository(Invoice) private invoiceRepo: Repository<Invoice>,
    @InjectRepository(Coupon) private couponRepo: Repository<Coupon>,
    @InjectRepository(User) private userRepo: Repository<User>,
    private fawaterkService: FawaterkService,
  ) {}


  // GET /api/categories - All categories for dropdowns & admin tables
  @Get('categories')
  async getAllCategories() {
    const cats = await this.categoryRepo.find({ order: { order: 'ASC' } });
    return cats.map(c => ({
      ...c,
      text: c.name || `${c.titleFirst || ''} ${c.titleLast || ''}`.trim() || `فئة ${c.id}`
    }));
  }

  // GET /api/categories_info - Categories with their courses
  @Get('categories_info')
  async getCategoriesInfo() {
    const categories = await this.categoryRepo.find({
      where: { is_published: true },
      order: { order: 'ASC' },
    });

    const allPublishedCourses = await this.courseRepo.find({
      where: { is_published: true },
      order: { order: 'ASC' },
    });

    if (categories.length === 0) {
      return [
        {
          id: 1,
          name: 'جميع الكورسات',
          titleFirst: 'جميع',
          titleLast: 'الكورسات',
          courses: allPublishedCourses,
        },
      ];
    }

    const result = [];
    const usedCourseIds = new Set<number>();

    for (const cat of categories) {
      const courses = allPublishedCourses.filter(c => c.category_id === cat.id);
      courses.forEach(c => usedCourseIds.add(c.id));
      result.push({
        id: cat.id,
        name: cat.name,
        titleFirst: cat.titleFirst,
        titleLast: cat.titleLast,
        courses,
      });
    }

    const uncategorized = allPublishedCourses.filter(c => !usedCourseIds.has(c.id));
    if (uncategorized.length > 0) {
      if (result.length > 0) {
        result[0].courses.push(...uncategorized);
      } else {
        result.push({
          id: 1,
          name: 'أحدث الكورسات',
          titleFirst: 'أحدث',
          titleLast: 'الكورسات',
          courses: uncategorized,
        });
      }
    }

    return result;
  }

  // GET /api/categories/:id/sellables
  @Get('categories/:id/sellables')
  async getCategoryCourses(@Param('id') id: number) {
    const allPublished = await this.courseRepo.find({
      where: { is_published: true },
      order: { order: 'ASC' },
    });

    const catCourses = allPublished.filter(c => c.category_id === Number(id));
    const uncategorized = allPublished.filter(c => !c.category_id || Number(c.category_id) === 0);

    const combined = [...catCourses];
    for (const u of uncategorized) {
      if (!combined.some(c => c.id === u.id)) {
        combined.push(u);
      }
    }
    return combined;
  }

  // GET /api/sellables - All published courses
  @Get('sellables')
  async getAllCourses() {
    return this.courseRepo.find({
      where: { is_published: true },
      order: { order: 'ASC' },
    });
  }

  // GET /api/sellables/year/:year
  @Get('sellables/year/:year')
  async getCoursesByYear(@Param('year') year: number) {
    return this.courseRepo.find({
      where: { year, is_published: true },
      order: { order: 'ASC' },
    });
  }

  // GET /api/sellables/subscribed - User's subscribed courses
  @UseGuards(JwtAuthGuard)
  @Get(['sellables/subscribed', 'sellables/not_renamed/subscribed', 'sellables/only_renamed/subscribed'])
  async getSubscribedCourses(@Req() req: any) {
    if (!req.user) return [];
    const subs = await this.subRepo.find({
      where: { user_id: req.user.id, status: 'active' },
    });
    if (subs.length === 0) return [];
    const courseIds = subs.map((s) => s.course_id);
    const courses = [];

    const path = req.url || '';
    const isNotRenamed = path.includes('not_renamed');
    const isOnlyRenamed = path.includes('only_renamed');

    for (const id of courseIds) {
      const course = await this.courseRepo.findOne({ where: { id } });
      if (course) {
        const hasRenamedTo = !!course.renamed_to;
        if (isNotRenamed && hasRenamedTo) continue;
        if (isOnlyRenamed && !hasRenamedTo) continue;
        courses.push(course);
      }
    }
    return courses;
  }

  // GET /api/sellables/:id - Single course with sections, content counts
  @Get('sellables/:id')
  async getCourse(@Param('id') id: number, @Req() req: any) {
    const course = await this.courseRepo.findOne({ where: { id } });
    if (!course) {
      return { message: 'الكورس غير موجود' };
    }

    let subscriptions_count = 0;
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      try {
        const token = authHeader.split(' ')[1];
        const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64').toString());
        const userId = payload.sub || payload.id;
        if (userId) {
          const sub = await this.subRepo.findOne({
            where: { user_id: userId, course_id: id, status: 'active' },
          });
          if (sub) subscriptions_count = 1;
        }
      } catch (e) {}
    }

    const sections = await this.sectionRepo.find({
      where: { course_id: id },
      order: { order: 'ASC' },
    });

    const sectionsWithContent = [];
    for (const section of sections) {
      const videos = await this.videoRepo.find({
        where: { section_id: section.id },
        order: { order: 'ASC' },
      });
      const books = await this.bookRepo.find({
        where: { section_id: section.id },
        order: { order: 'ASC' },
      });
      const exams = await this.examRepo.find({
        where: { section_id: section.id },
        order: { order: 'ASC' },
      });

      sectionsWithContent.push({
        ...section,
        videos,
        books,
        exams,
        video_count: videos.length,
        book_count: books.length,
        exam_count: exams.length,
      });
    }

    let totalDuration = 0;
    let totalQuestionsQuantity = 0;
    for (const s of sectionsWithContent) {
      for (const v of s.videos) {
        totalDuration += v.duration || 0;
      }
      for (const e of s.exams) {
        const partitions = await this.partitionRepo.find({ where: { exam_id: e.id } });
        for (const p of partitions) {
          const count = await this.questionRepo.count({ where: { partition_id: p.id } });
          totalQuestionsQuantity += count;
        }
      }
    }

    return {
      ...course,
      sections: sectionsWithContent,
      total_videos_duration: totalDuration,
      total_questions_quantity: totalQuestionsQuantity,
      section_count: sections.length,
      subscriptions_count,
    };
  }

  // GET /api/sellables/course/:id/content - Used in frontend course content view
  @Get('sellables/course/:id/content')
  async getCourseContent(@Param('id') id: number, @Req() req: any) {
    const sections = await this.sectionRepo.find({
      where: { course_id: id },
      order: { order: 'ASC' },
    });

    const result = [];
    for (const section of sections) {
      const videos = await this.videoRepo.find({ where: { section_id: section.id } });
      const books = await this.bookRepo.find({ where: { section_id: section.id } });
      const exams = await this.examRepo.find({ where: { section_id: section.id } });

      let sectionables = [];

      videos.forEach(v => sectionables.push({
         id: 'v' + v.id,
         sectionable_type: 'video',
         is_locked: false,
         sectionable: v,
         order: v.order || 0
      }));
      books.forEach(b => sectionables.push({
         id: 'b' + b.id,
         sectionable_type: 'book',
         is_locked: false,
         sectionable: b,
         order: b.order || 0
      }));
      exams.forEach(e => sectionables.push({
         id: e.id,
         sectionable_type: 'exam',
         is_locked: false,
         sectionable: e,
         order: e.order || 0
      }));

      sectionables.sort((a, b) => a.order - b.order);

      result.push({
        ...section,
        sectionables
      });
    }

    return result;
  }

  // ===================== SECTIONABLES (VIDEO/BOOK/EXAM) =====================

  @UseGuards(JwtAuthGuard)
  @Get('sellables/course/:id/sections/:section_id/sectionables/:item_id')
  async getSectionableItem(
    @Req() req: any,
    @Param('id') courseId: number,
    @Param('section_id') section_id: number,
    @Param('item_id') item_id: string
  ) {
    const userId = req.user?.id;
    const course = await this.courseRepo.findOne({ where: { id: Number(courseId) } });
    if (!course) {
      throw new HttpException({ message: 'الكورس غير موجود' }, HttpStatus.NOT_FOUND);
    }

    // Check subscription if course is paid
    if (!course.is_free_trial && course.price > 0) {
      const isSubscribed = await this.subRepo.findOne({
        where: { user_id: userId, course_id: Number(courseId), status: 'active' },
      });
      const isAdmin = req.user?.role === 'admin' || req.user?.is_admin;
      if (!isSubscribed && !isAdmin) {
        throw new HttpException({ message: 'يجب الاشتراك في هذا الكورس أولاً لمشاهدة هذا المحتوى' }, HttpStatus.FORBIDDEN);
      }
    }

    if (item_id.startsWith('v')) {
      const realId = parseInt(item_id.slice(1));
      let video = await this.videoRepo.findOne({ where: { id: realId, section_id: Number(section_id) } });
      if (!video) video = await this.videoRepo.findOne({ where: { id: realId } });
      if (!video) throw new HttpException({ message: 'الفيديو غير موجود' }, HttpStatus.NOT_FOUND);
      return { sectionable_type: 'video', sectionable: video };
    } else if (item_id.startsWith('b')) {
      const realId = parseInt(item_id.slice(1));
      let book = await this.bookRepo.findOne({ where: { id: realId, section_id: Number(section_id) } });
      if (!book) book = await this.bookRepo.findOne({ where: { id: realId } });
      if (!book) throw new HttpException({ message: 'الكتاب غير موجود' }, HttpStatus.NOT_FOUND);
      return { sectionable_type: 'book', sectionable: book };
    } else {
      // Fallback for URLs without prefix
      const parsedId = parseInt(item_id);
      let video = await this.videoRepo.findOne({ where: { id: parsedId, section_id: Number(section_id) } });
      if (!video) video = await this.videoRepo.findOne({ where: { id: parsedId } });
      if (video) return { sectionable_type: 'video', sectionable: video };
      
      let book = await this.bookRepo.findOne({ where: { id: parsedId, section_id: Number(section_id) } });
      if (!book) book = await this.bookRepo.findOne({ where: { id: parsedId } });
      if (book) return { sectionable_type: 'book', sectionable: book };

      let exam = await this.examRepo.findOne({ where: { id: parsedId, section_id: Number(section_id) } });
      if (!exam) exam = await this.examRepo.findOne({ where: { id: parsedId } });
      if (exam) return { sectionable_type: 'exam', sectionable: exam };
    }
    throw new HttpException({ message: 'عنصر غير موجود' }, HttpStatus.NOT_FOUND);
  }

  @UseGuards(JwtAuthGuard)
  @Post('sellables/course/:id/sections/:section_id/sectionables/:item_id/videos/:video_id/video_views')
  async createVideoView(@Req() req: any, @Param('video_id') video_id: number) {
    const userId = req.user?.sub || req.user?.id || 1;
    const view = this.videoViewRepo.create({
      user_id: userId,
      video_id: Number(video_id),
    });
    const saved = await this.videoViewRepo.save(view);
    return { id: saved.id };
  }

  @UseGuards(JwtAuthGuard)
  @Post('sellables/course/:id/sections/:section_id/sectionables/:item_id/videos/:video_id/video_views/:view_id')
  async updateVideoView() {
    return { success: true };
  }

  @UseGuards(JwtAuthGuard)
  @Get('sellables/course/:id/sections/:section_id/sectionables/exams/:exam_id')
  async getExamContent(@Req() req: any, @Param('exam_id') exam_id: number) {
    const exam = await this.examRepo.findOne({ where: { id: Number(exam_id) } });
    if (!exam) throw new HttpException({ message: 'الامتحان غير موجود' }, HttpStatus.NOT_FOUND);
    
    let partitions = await this.partitionRepo.find({ where: { exam_id: Number(exam_id) } });
    let partitionIds = partitions.map(p => p.id);
    if (partitionIds.length === 0) {
      partitions = await this.partitionRepo.find();
      partitionIds = partitions.map(p => p.id);
    }

    let rawQuestions: any[] = [];
    if (partitionIds.length > 0) {
      rawQuestions = await this.questionRepo.find({ 
        where: { partition_id: In(partitionIds) },
        order: { order: 'ASC' }
      });
    }
    if (rawQuestions.length === 0) {
      rawQuestions = await this.questionRepo.find({ order: { order: 'ASC' } });
    }

    const questions = rawQuestions.map(q => {
      let opts = q.options;
      if (typeof opts === 'string') {
        try { opts = JSON.parse(opts); } catch (e) { opts = []; }
      }
      opts = Array.isArray(opts) ? opts : [];
      return {
        ...q,
        title: q.question || 'سؤال',
        options: opts,
        answer_1: opts[0] || '',
        answer_2: opts[1] || '',
        answer_3: opts[2] || '',
        answer_4: opts[3] || '',
      };
    });

    const userId = req.user?.sub || req.user?.id || 1;
    let examResult = await this.examResultRepo.findOne({
      where: { user_id: userId, exam_id: Number(exam_id), status: 'in_progress' }
    });
    if (!examResult) {
      examResult = this.examResultRepo.create({
        user_id: userId,
        exam_id: Number(exam_id),
        score: 0,
        total: questions.length,
        status: 'in_progress',
        answers: [],
      });
      examResult = await this.examResultRepo.save(examResult);
    }

    return { 
      ...exam, 
      sectionable: { ...exam, is_continuable: true, show_results: exam.show_result },
      exam_open_limit: exam.max_attempts || 0,
      questions, 
      exam_result: { id: examResult.id }, 
      remaining_duration: exam.duration || 60,
    };
  }

  @UseGuards(JwtAuthGuard)
  @Get('sellables/course/:id/sections/:section_id/sectionables/exams/:exam_id/continue/:result_id')
  async continueExam(@Req() req: any, @Param('exam_id') exam_id: number, @Param('result_id') result_id: string) {
    const content = await this.getExamContent(req, exam_id);
    return {
       exam: content,
       questions: content.questions
    };
  }

  @UseGuards(JwtAuthGuard)
  @Post('sellables/course/:id/sections/:section_id/sectionables/exams/:exam_id/save_answers/:result_id')
  async saveAnswers(@Req() req: any, @Param('exam_id') exam_id: number, @Param('result_id') result_id: string, @Body() body: any) {
    const userId = req.user?.sub || req.user?.id || 1;
    const { questions, timer, submit_type } = body;
    
    let score = 0;
    const qList = Array.isArray(questions) ? questions : [];
    const answers = qList.map(q => {
       const isCorrect = q.selected_answer && q.options && (q.selected_answer === q.options[q.answer] || q.selected_answer === q.options[Number(q.answer) - 1]);
       if (isCorrect) score++;
       return {
          ...q,
          is_correct: isCorrect,
          correct_answer: q.options ? (q.options[q.answer] || q.options[0]) : ''
       };
    });

    const parsedResultId = parseInt(result_id);
    let result = !isNaN(parsedResultId) ? await this.examResultRepo.findOne({ where: { id: parsedResultId } }) : null;

    if (!result) {
      result = this.examResultRepo.create({
        user_id: userId,
        exam_id: Number(exam_id),
      });
    }

    result.score = score;
    result.total = qList.length;
    result.answers = answers;
    if (submit_type === 'submit') {
      result.status = 'completed';
    }
    const saved = await this.examResultRepo.save(result);
    return { id: saved.id, result: saved.score };
  }

  @UseGuards(JwtAuthGuard)
  @Post('sellables/course/:id/sections/:section_id/sectionables/exams/:exam_id/exam_results/:result_id/finish')
  async finishExamResult(@Req() req: any, @Param('result_id') result_id: string) {
    const result = await this.examResultRepo.findOne({ where: { id: parseInt(result_id) } });
    if (result) {
      result.status = 'completed';
      await this.examResultRepo.save(result);
      return { result: result.score };
    }
    return { result: 0 };
  }

  @UseGuards(JwtAuthGuard)
  @Get('sellables/course/:id/sections/:section_id/sectionables/exams/:exam_id/exam_results')
  async getExamResults(@Req() req: any, @Param('exam_id') exam_id: number) {
    const userId = req.user?.sub || req.user?.id || 1;
    const results = await this.examResultRepo.find({ where: { user_id: userId, exam_id: Number(exam_id) } });
    
    return results.map(r => ({
      id: r.id,
      created_at: r.created_at,
      duration: 0,
      times_opened: 1,
      time_spent: 0,
      questions_quantity: r.total,
      is_selected_count: r.answers ? r.answers.filter(a => a.selected_answer).length : 0,
      is_finished: r.status === 'completed',
      result: r.score
    }));
  }

  @UseGuards(JwtAuthGuard)
  @Get('exam_results/:id')
  async getGlobalExamResult(@Param('id') id: string) {
    const result = await this.examResultRepo.findOne({ where: { id: parseInt(id) } });
    if (!result) throw new HttpException({ message: 'النتيجة غير موجودة' }, HttpStatus.NOT_FOUND);
    
    const exam = await this.examRepo.findOne({ where: { id: result.exam_id } });

    return {
      id: result.id,
      questions_quantity: result.total,
      result: result.score,
      is_selected_count: result.answers ? result.answers.filter(a => a.selected_answer).length : 0,
      wrong_answers_count: result.total - result.score,
      exam: { name: exam ? exam.name : 'اختبار' },
      answers: result.answers || []
    };
  }

  @UseGuards(JwtAuthGuard)
  @Get('exam_results/admin/:id')
  async getAdminExamResult(@Param('id') id: string) {
    return this.getGlobalExamResult(id);
  }

  // ===================== COURSE SUBSCRIPTION & FAWRY FLOW =====================

  @UseGuards(JwtAuthGuard)
  @Post('sellables/course/:id/subscribe_pre_request')
  async subscribePreRequest(@Param('id') id: number, @Req() req: any) {
    const userId = req.user?.id || 1;
    const courseId = Number(id);
    const previousInvoices = await this.invoiceRepo.find({
      where: { user_id: userId, course_id: courseId },
      order: { id: 'DESC' },
      take: 5,
    });
    const course = await this.courseRepo.findOne({ where: { id: courseId } });
    const formatted = previousInvoices.map((inv) => {
      const invId = inv.invoice_id || inv.id;
      const invKey = inv.invoice_key || inv.reference_number || `${inv.id}`;
      const url = inv.url || `https://app.fawaterk.com/invoice/${invId}/${invKey}`;
      return {
        ...inv,
        invoice_id: invId,
        invoice_key: invKey,
        invoice_provider: inv.invoice_provider || 'fawaterk',
        url,
        total_price: inv.amount,
        payment_time: inv.status === 'paid' ? inv.created_at : null,
        invoice_subscriptions: [
          {
            price: inv.amount || course?.price || 0,
            course_id: inv.course_id,
            invoice_subscriptionable: course,
          },
        ],
      };
    });
    return { previous_invoices: formatted };
  }

  @UseGuards(JwtAuthGuard)
  @Post('sellables/course/:id/validate_coupon')
  async validateCoupon(@Param('id') id: number, @Body() body: any) {
    const rawCode = (body.coupon || body.code || '').trim().toUpperCase();
    if (!rawCode) {
      throw new HttpException(
        { errors: { coupon: ['الرجاء إدخال كود الكوبون'] } },
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }

    const coupon = await this.couponRepo.findOne({ where: { code: rawCode } });
    if (!coupon) {
      throw new HttpException(
        { errors: { coupon: ['الكوبون غير صحيح أو غير موجود'] } },
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }

    if (coupon.max_uses && coupon.current_uses >= coupon.max_uses) {
      throw new HttpException(
        { errors: { coupon: ['تم استهلاك هذا الكوبون بالكامل'] } },
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }

    const course = await this.courseRepo.findOne({ where: { id } });
    const coursePrice = Number(course?.price) || 0;

    let discount = 0;
    if (coupon.type === 'percentage') {
      discount = Math.round((coursePrice * Number(coupon.discount)) / 100);
    } else {
      discount = Math.min(coursePrice, Number(coupon.discount));
    }

    return {
      message: `تم تطبيق الكوبون بنجاح (خصم ${discount} ج.م)`,
      discount,
      coupon: {
        code: coupon.code,
        discount: coupon.discount,
        type: coupon.type,
      },
    };
  }

  @UseGuards(JwtAuthGuard)
  @Post('sellables/course/:id/subscribe_request')
  async subscribeRequest(@Param('id') id: number, @Req() req: any, @Body() body: any) {
    const userId = req.user?.id || 1;
    const course = await this.courseRepo.findOne({ where: { id } });
    if (!course) {
      throw new HttpException({ message: 'الكورس غير موجود' }, HttpStatus.NOT_FOUND);
    }

    const existingSub = await this.subRepo.findOne({
      where: { user_id: userId, course_id: id, status: 'active' },
    });
    if (existingSub) {
      throw new HttpException(
        { message: 'أنت مشترك بالفعل في هذا الكورس' },
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }

    let discount = 0;
    const rawCoupon = (body.coupon || body.code || '').trim().toUpperCase();
    if (rawCoupon) {
      const coupon = await this.couponRepo.findOne({ where: { code: rawCoupon } });
      if (coupon && (!coupon.max_uses || coupon.current_uses < coupon.max_uses)) {
        if (coupon.type === 'percentage') {
          discount = Math.round((course.price * Number(coupon.discount)) / 100);
        } else {
          discount = Math.min(course.price, Number(coupon.discount));
        }
        await this.couponRepo.increment({ id: coupon.id }, 'current_uses', 1);
      }
    }

    const coursePrice = Number(course.price) || 0;
    const finalAmount = Math.max(0, coursePrice - discount);

    const user = await this.userRepo.findOne({ where: { id: userId } });
    const fawData = await this.fawaterkService.createInvoiceLink({
      amount: finalAmount,
      user: user || { id: userId },
      courseName: course.name,
      courseId: id,
    });

    const invoice = this.invoiceRepo.create({
      user_id: userId,
      course_id: id,
      amount: finalAmount,
      status: finalAmount === 0 ? 'paid' : 'pending',
      method: 'fawaterk',
      invoice_id: fawData.invoice_id,
      invoice_key: fawData.invoice_key,
      invoice_provider: 'fawaterk',
      reference_number: fawData.referenceNumber,
      url: fawData.url,
      notes: `كود فوري المرجعي: ${fawData.referenceNumber}`,
    });
    await this.invoiceRepo.save(invoice);

    if (finalAmount === 0) {
      const sub = this.subRepo.create({
        user_id: userId,
        course_id: id,
        status: 'active',
        method: 'coupon_free',
      });
      await this.subRepo.save(sub);
      await this.courseRepo.increment({ id }, 'subscription_count', 1);

      return {
        message: 'تم الاشتراك في الكورس بنجاح!',
        referenceNumber: fawData.referenceNumber,
        invoice_id: fawData.invoice_id,
        invoice_key: fawData.invoice_key,
        url: `/course/${id}`,
      };
    }

    return {
      message: 'تم انشاء الفاتورة بنجاح',
      referenceNumber: fawData.referenceNumber,
      invoice_id: fawData.invoice_id,
      invoice_key: fawData.invoice_key,
      url: fawData.url,
    };
  }

  @UseGuards(JwtAuthGuard)
  @Post('sellables/course/:id/subscribe_from_wallet')
  async subscribeFromWallet(@Param('id') id: number, @Req() req: any) {
    const userId = req.user?.id || 1;
    const existingSub = await this.subRepo.findOne({ where: { user_id: userId, course_id: id, status: 'active' } });
    if (existingSub) {
      throw new HttpException({ message: 'أنت مشترك بالفعل في هذا الكورس' }, HttpStatus.UNPROCESSABLE_ENTITY);
    }

    const course = await this.courseRepo.findOne({ where: { id } });
    if (!course) throw new HttpException({ message: 'الكورس غير موجود' }, HttpStatus.NOT_FOUND);

    const records = await this.courseRepo.query('SELECT type, amount FROM wallet_records WHERE user_id = ?', [userId]);
    let balance = 0;
    for (const r of records) {
      balance += (r.type === 'deduct') ? -r.amount : r.amount;
    }

    if (balance < course.price) {
      throw new HttpException({ message: 'رصيد المحفظة غير كافٍ للاشتراك' }, HttpStatus.UNPROCESSABLE_ENTITY);
    }

    await this.courseRepo.query('INSERT INTO wallet_records (user_id, amount, type, description) VALUES (?, ?, ?, ?)', [userId, course.price, 'deduct', 'الاشتراك في كورس من المحفظة']);

    const sub = this.subRepo.create({
      user_id: userId,
      course_id: id,
      status: 'active',
      method: 'wallet'
    });
    await this.subRepo.save(sub);
    await this.courseRepo.increment({ id }, 'subscription_count', 1);
    
    return { message: 'تم الاشتراك بنجاح باستخدام المحفظة' };
  }

  // Fawry Payment Webhook / Callback Handler (IPN)
  @Post(['fawry/callback', 'payments/fawry/callback', 'fawry/ipn'])
  async fawryCallback(@Body() body: any) {
    const refNum = body.fawryRefNumber || body.referenceNumber || body.reference_number || body.merchantRefNum || body.orderNumber;
    const orderStatus = (body.orderStatus || body.paymentStatus || body.status || 'PAID').toUpperCase();

    if (!refNum) {
      return { status: 'failed', message: 'Reference number missing' };
    }

    let invoice = await this.invoiceRepo.findOne({
      where: [{ notes: Like(`%${refNum}%`) }, { id: Number(refNum) || 0 }],
    });

    if (invoice) {
      if (orderStatus === 'PAID' || orderStatus === 'SUCCESS') {
        invoice.status = 'paid';
        await this.invoiceRepo.save(invoice);

        if (invoice.course_id && invoice.user_id) {
          const existingSub = await this.subRepo.findOne({
            where: { user_id: invoice.user_id, course_id: invoice.course_id, status: 'active' },
          });
          if (!existingSub) {
            const sub = this.subRepo.create({
              user_id: invoice.user_id,
              course_id: invoice.course_id,
              status: 'active',
              method: 'fawry',
            });
            await this.subRepo.save(sub);
            await this.courseRepo.increment({ id: invoice.course_id }, 'subscription_count', 1);
          }
        }
      }
      return { status: 'success', message: 'Invoice and subscription processed successfully', invoice_id: invoice.id };
    }

    return { status: 'success', message: 'Notification received' };
  }

  @Get(['fawry/callback', 'payments/fawry/callback'])
  async fawryCallbackGet(@Query() query: any) {
    const refNum = query.fawryRefNumber || query.referenceNumber || query.merchantRefNum || query.orderNumber;
    const orderStatus = (query.orderStatus || query.status || 'PAID').toUpperCase();
    if (refNum) {
      const invoice = await this.invoiceRepo.findOne({
        where: [{ notes: Like(`%${refNum}%`) }, { id: Number(refNum) || 0 }],
      });
      if (invoice && (orderStatus === 'PAID' || orderStatus === 'SUCCESS')) {
        invoice.status = 'paid';
        await this.invoiceRepo.save(invoice);
        if (invoice.course_id && invoice.user_id) {
          const existingSub = await this.subRepo.findOne({
            where: { user_id: invoice.user_id, course_id: invoice.course_id, status: 'active' },
          });
          if (!existingSub) {
            const sub = this.subRepo.create({
              user_id: invoice.user_id,
              course_id: invoice.course_id,
              status: 'active',
              method: 'fawry',
            });
            await this.subRepo.save(sub);
            await this.courseRepo.increment({ id: invoice.course_id }, 'subscription_count', 1);
          }
        }
      }
    }
    return { status: 'success', message: 'Fawry payment processed' };
  }


  // GET /api/courses/prepaidable
  @Get('courses/prepaidable')
  async getPrepaidableCourses() {
    return this.courseRepo.find({
      where: { is_prepaidable: true, is_published: true },
    });
  }

  // ===================== ADMIN COURSES CRUD =====================

  @Get('courses/:id')
  async getCourseById(@Param('id') id: number) {
    const course = await this.courseRepo.findOne({ where: { id: Number(id) } });
    if (!course) {
      throw new HttpException('لم يتم العثور على الكورس', HttpStatus.NOT_FOUND);
    }
    return course;
  }

  @Get('courses/:id/sections')
  async getCourseSections(@Param('id') id: number) {
    const sections = await this.sectionRepo.find({
      where: { course_id: Number(id) },
      order: { order: 'ASC' },
    });

    const result = [];
    for (const section of sections) {
      const videos = await this.videoRepo.find({ where: { section_id: section.id }, order: { order: 'ASC' } });
      const books = await this.bookRepo.find({ where: { section_id: section.id }, order: { order: 'ASC' } });
      const exams = await this.examRepo.find({ where: { section_id: section.id }, order: { order: 'ASC' } });

      let sectionables: any[] = [];

      videos.forEach(v => sectionables.push({
         id: 'v' + v.id,
         sectionable_id: v.id,
         sectionable_type: 'video',
         is_locked: false,
         sectionable: v,
         order: v.order || 0
      }));
      books.forEach(b => sectionables.push({
         id: 'b' + b.id,
         sectionable_id: b.id,
         sectionable_type: 'book',
         is_locked: false,
         sectionable: b,
         order: b.order || 0
      }));
      exams.forEach(e => sectionables.push({
         id: e.id,
         sectionable_id: e.id,
         sectionable_type: 'exam',
         is_locked: false,
         sectionable: e,
         order: e.order || 0
      }));

      sectionables.sort((a, b) => a.order - b.order);

      result.push({
        ...section,
        sectionables
      });
    }

    return result;
  }

  @UseGuards(AdminAuthGuard)
  @Post('courses/:id/sections')
  async updateCourseSections(@Param('id') id: number, @Body() body: any) {
    const { sections } = body;
    if (Array.isArray(sections)) {
      for (let sIdx = 0; sIdx < sections.length; sIdx++) {
        const s = sections[sIdx];
        if (s.id) {
          await this.sectionRepo.update(s.id, {
            name: s.name,
            description: s.description,
            order: sIdx,
            course_id: Number(id),
          });

          if (Array.isArray(s.sectionables)) {
            for (let itemIdx = 0; itemIdx < s.sectionables.length; itemIdx++) {
              const item = s.sectionables[itemIdx];
              const itemRealId = item.sectionable?.id || item.sectionable_id || (typeof item.id === 'string' && item.id.startsWith('v') ? Number(item.id.slice(1)) : typeof item.id === 'string' && item.id.startsWith('b') ? Number(item.id.slice(1)) : Number(item.id));
              
              if (item.sectionable_type === 'video') {
                await this.videoRepo.update(itemRealId, {
                  section_id: s.id,
                  order: itemIdx,
                });
              } else if (item.sectionable_type === 'book') {
                await this.bookRepo.update(itemRealId, {
                  section_id: s.id,
                  order: itemIdx,
                });
              } else if (item.sectionable_type === 'exam' || item.sectionable?.type === 'exam' || item.sectionable?.type === 'hm') {
                const updateData: any = {
                  section_id: s.id,
                  order: itemIdx,
                };
                if (item.exam_open_limit !== undefined) {
                  updateData.max_attempts = Number(item.exam_open_limit) || 1;
                }
                await this.examRepo.update(itemRealId, updateData);
              }
            }
          }
        }
      }
    }
    return { message: 'تم تعديل المجموعات بنجاح' };
  }

  @UseGuards(AdminAuthGuard)
  @Post('courses')
  @UseInterceptors(
    AnyFilesInterceptor({
      storage: diskStorage({
        destination: (req, file, cb) => {
          const dir = './uploads/courses';
          if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
          cb(null, dir);
        },
        filename: (req, file, cb) => {
          const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
          cb(null, `course-${uniqueSuffix}${extname(file.originalname)}`);
        },
      }),
    }),
  )
  async createCourse(@Body() body: any, @UploadedFiles() files: any[]) {
    const pictureFile = files?.find(f => f.fieldname === 'picture' || f.fieldname === 'image');
    if (pictureFile) {
      body.picture = `uploads/courses/${pictureFile.filename}`;
    }
    const allowedKeys = this.courseRepo.metadata.columns.map(c => c.propertyName);
    const createData: any = {};
    for (const key of allowedKeys) {
      if (key in body && body[key] !== undefined && key !== 'id') {
        createData[key] = body[key];
      }
    }
    if (!createData.category_id || Number(createData.category_id) === 0) {
      const firstCats = await this.categoryRepo.find({ order: { order: 'ASC' }, take: 1 });
      if (firstCats && firstCats.length > 0) {
        createData.category_id = firstCats[0].id;
      }
    }
    const course = this.courseRepo.create(createData);
    await this.courseRepo.save(course);
    return { message: `تم اضافة الكورس بنجاح`, course };
  }

  @UseGuards(AdminAuthGuard)
  @Post('courses/:id')
  @UseInterceptors(
    AnyFilesInterceptor({
      storage: diskStorage({
        destination: (req, file, cb) => {
          const dir = './uploads/courses';
          if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
          cb(null, dir);
        },
        filename: (req, file, cb) => {
          const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
          cb(null, `course-${uniqueSuffix}${extname(file.originalname)}`);
        },
      }),
    }),
  )
  async updateCourse(@Param('id') id: number, @Body() body: any, @UploadedFiles() files: any[]) {
    const course = await this.courseRepo.findOne({ where: { id: Number(id) } });
    if (!course) {
      throw new HttpException('لم يتم العثور على الكورس', HttpStatus.NOT_FOUND);
    }
    const pictureFile = files?.find(f => f.fieldname === 'picture' || f.fieldname === 'image');
    if (pictureFile) {
      body.picture = `uploads/courses/${pictureFile.filename}`;
    }
    const allowedKeys = this.courseRepo.metadata.columns.map(c => c.propertyName);
    const updateData: any = {};
    for (const key of allowedKeys) {
      if (key in body && body[key] !== undefined && key !== 'id') {
        updateData[key] = body[key];
      }
    }
    if (Object.keys(updateData).length > 0) {
      await this.courseRepo.update(id, updateData);
    }
    return { message: `تم تعديل الكورس بنجاح` };
  }

  @UseGuards(AdminAuthGuard)
  @Delete('courses/:id')
  async deleteCourse(@Param('id') id: number) {
    await this.courseRepo.delete(id);
    return { message: `تم حذف الكورس بنجاح` };
  }

  // ===================== CATEGORIES CRUD =====================

  @UseGuards(AdminAuthGuard)
  @Post('categories')
  @UseInterceptors(AnyFilesInterceptor())
  async createCategory(@Body() body: any) {
    const cat = this.categoryRepo.create({
      name: body.name || body.titleFirst || 'فئة جديدة',
      titleFirst: body.titleFirst || body.name || '',
      titleLast: body.titleLast || '',
      order: body.order ? Number(body.order) : 0,
      is_published: body.is_published !== undefined ? Boolean(body.is_published) : true,
    });
    await this.categoryRepo.save(cat);
    return { message: 'تم اضافة الفئة بنجاح', category: cat };
  }

  @UseGuards(AdminAuthGuard)
  @Post('categories/:id')
  @UseInterceptors(AnyFilesInterceptor())
  async updateCategory(@Param('id') id: number, @Body() body: any) {
    await this.categoryRepo.update(id, body);
    return { message: 'تم تعديل الفئة بنجاح' };
  }

  @UseGuards(AdminAuthGuard)
  @Delete('categories/:id')
  async deleteCategory(@Param('id') id: number) {
    await this.categoryRepo.delete(id);
    return { message: 'تم حذف الفئة بنجاح' };
  }
}
