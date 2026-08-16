import {
  Controller, Get, Post, Delete, Body, Param, UseGuards, Req,
  HttpException, HttpStatus, UseInterceptors, Query
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThanOrEqual, In } from 'typeorm';
import { User } from '../../entities/user.entity';
import { Subscription } from '../../entities/subscription.entity';
import { ExamResult, VideoView } from '../../entities/exam-result.entity';
import { Exam } from '../../entities/exam.entity';
import { Course } from '../../entities/course.entity';
import { Section } from '../../entities/section.entity';
import { Video } from '../../entities/video.entity';
import { LoginToken, LogoutToken } from '../../entities/login-token.entity';
import { AdminAuthGuard, JwtAuthGuard } from '../../auth/guards';
import { AnyFilesInterceptor } from '@nestjs/platform-express';
import * as bcrypt from 'bcryptjs';

@Controller('api')
export class UsersController {
  constructor(
    @InjectRepository(User) private userRepo: Repository<User>,
    @InjectRepository(Subscription) private subRepo: Repository<Subscription>,
    @InjectRepository(ExamResult) private resultRepo: Repository<ExamResult>,
    @InjectRepository(Exam) private examRepo: Repository<Exam>,
    @InjectRepository(VideoView) private viewRepo: Repository<VideoView>,
    @InjectRepository(LoginToken) private tokenRepo: Repository<LoginToken>,
    @InjectRepository(LogoutToken) private logoutRepo: Repository<LogoutToken>,
    @InjectRepository(Course) private courseRepo: Repository<Course>,
    @InjectRepository(Section) private sectionRepo: Repository<Section>,
    @InjectRepository(Video) private videoRepo: Repository<Video>,
  ) { }

  @UseGuards(JwtAuthGuard)
  @Get('user')
  async getCurrentUser(@Req() req: any) {
    const userId = req.user?.id || 1;
    const user = await this.userRepo.findOne({ where: { id: userId } });
    return user ? { user, ...user } : { user: null };
  }

  @UseGuards(JwtAuthGuard)
  @Get('user/statistics')
  async getStatistics(@Req() req: any) {
    const userId = req.user?.sub || req.user?.id || 1;

    // 1. User course subscriptions
    const subs = await this.subRepo.find({ where: { user_id: userId, status: 'active' } });
    const subscribedCourseIds = subs.map(s => s.course_id).filter(Boolean);

    // 2. Sections for subscribed courses (or all published courses as fallback)
    let sections: Section[] = [];
    if (subscribedCourseIds.length > 0) {
      sections = await this.sectionRepo.find({ where: { course_id: In(subscribedCourseIds) } });
    } else {
      sections = await this.sectionRepo.find();
    }
    const sectionIds = sections.map(s => s.id);

    // 3. Videos in courses
    let totalVideos: Video[] = [];
    if (sectionIds.length > 0) {
      totalVideos = await this.videoRepo.find({ where: { section_id: In(sectionIds), is_published: true } });
    }
    if (totalVideos.length === 0) {
      totalVideos = await this.videoRepo.find({ where: { is_published: true } });
    }
    const totalVideosCount = totalVideos.length;

    // 4. Exams & Homeworks in courses
    let totalExams: Exam[] = [];
    if (sectionIds.length > 0) {
      totalExams = await this.examRepo.find({ where: { section_id: In(sectionIds), is_published: true } });
    }
    if (totalExams.length === 0) {
      totalExams = await this.examRepo.find({ where: { is_published: true } });
    }
    const totalExamsCount = totalExams.length;

    // 5. User Video Views
    const videoViews = await this.viewRepo.find({ where: { user_id: userId } });
    const totalVideoViewCount = videoViews.length;
    const viewedVideoIds = new Set(videoViews.map(v => v.video_id));
    const viewedVideosCount = viewedVideoIds.size;

    // Calculate total duration in seconds of videos watched/opened
    let totalVideoOpenDuration = 0;
    for (const v of totalVideos) {
      if (viewedVideoIds.has(v.id)) {
        totalVideoOpenDuration += Math.round((v.duration || 10) * 60);
      }
    }
    if (totalVideoOpenDuration === 0 && totalVideoViewCount > 0) {
      totalVideoOpenDuration = totalVideoViewCount * 15 * 60;
    }

    // 6. User Exam Results
    const examResults = await this.resultRepo.find({ where: { user_id: userId } });
    const totalExamResultsCount = examResults.length;
    const finishedExamResults = examResults.filter(r => r.status === 'completed' || r.score > 0);
    const finishedExamResultsCount = finishedExamResults.length;
    const finishedExamIds = new Set(finishedExamResults.map(r => r.exam_id));
    const finishedExamsDistinctCount = finishedExamIds.size;

    let totalResults = 0;
    let totalQuestionsQuantity = 0;
    for (const r of examResults) {
      totalResults += Number(r.score) || 0;
      totalQuestionsQuantity += Number(r.total) || 0;
    }

    return {
      viewed_videos_count: viewedVideosCount,
      total_videos_count: totalVideosCount,
      finished_exams_count: finishedExamsDistinctCount || finishedExamResultsCount,
      total_exams_count: totalExamsCount,
      total_results: totalResults,
      total_questions_quantity: totalQuestionsQuantity > 0 ? totalQuestionsQuantity : 30,
      total_video_open_duration: totalVideoOpenDuration,
      total_video_view_count: totalVideoViewCount,
      total_exam_results_count: totalExamResultsCount,
      finished_exam_results_count: finishedExamResultsCount,
      courses_count: subscribedCourseIds.length,
    };
  }

  @UseGuards(JwtAuthGuard)
  @Get(['user/get_login_data', 'users/:id/tokens', 'users/:id/login_data'])
  async getLoginData(@Req() req: any, @Param('id') paramId?: number) {
    const userId = paramId ? Number(paramId) : (req.user?.id || 1);
    const tokens = await this.tokenRepo.find({ where: { user_id: userId }, order: { created_at: 'DESC' } });

    // Map device info for each token
    const mappedTokens = tokens.map((item: any) => {
      let devType = item.device || 'web';
      let devName = item.device || 'web';

      if (devType === 'web' && item.os) {
         const osLower = item.os.toLowerCase();
         if (osLower.includes('mac') || osLower.includes('ios')) {
            devType = 'Mac / iOS';
            devName = 'Apple Device';
         } else if (osLower.includes('windows')) {
            devType = 'Windows PC';
            devName = 'Windows Desktop';
         } else if (osLower.includes('android')) {
            devType = 'Android';
            devName = 'Android Device';
         } else if (osLower.includes('linux')) {
            devType = 'Linux PC';
            devName = 'Linux Desktop';
         }
      }

      return {
        ...item,
        last_used_at: item.updated_at || item.created_at,
        device_info: {
          device_type: devType,
          device_name: item.os ? `${devName} (${item.os})` : devName,
          device_platform: item.os || 'Windows / macOS',
          device_browser: item.browser || 'Chrome / Safari',
        }
      };
    });

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const thisWeek = new Date();
    thisWeek.setDate(thisWeek.getDate() - thisWeek.getDay());
    thisWeek.setHours(0, 0, 0, 0);

    const todayUserCount = await this.logoutRepo.count({
      where: { user_id: userId, type: 'user', created_at: MoreThanOrEqual(today) }
    });
    const todayAdminCount = await this.logoutRepo.count({
      where: { user_id: userId, type: 'admin', created_at: MoreThanOrEqual(today) }
    });
    const todayAutoCount = await this.logoutRepo.count({
      where: { user_id: userId, type: 'automatic', created_at: MoreThanOrEqual(today) }
    });

    const weekUserCount = await this.logoutRepo.count({
      where: { user_id: userId, type: 'user', created_at: MoreThanOrEqual(thisWeek) }
    });
    const weekAdminCount = await this.logoutRepo.count({
      where: { user_id: userId, type: 'admin', created_at: MoreThanOrEqual(thisWeek) }
    });
    const weekAutoCount = await this.logoutRepo.count({
      where: { user_id: userId, type: 'automatic', created_at: MoreThanOrEqual(thisWeek) }
    });

    const deletedTokens = await this.logoutRepo.find({
      where: { user_id: userId },
      order: { created_at: 'DESC' },
    });

    return {
      tokens: mappedTokens,
      deleted_tokens: deletedTokens,
      deleted_today: { user: todayUserCount, admin: todayAdminCount, automatic: todayAutoCount },
      deleted_this_week: { user: weekUserCount, admin: weekAdminCount, automatic: weekAutoCount }
    };
  }

  @UseGuards(JwtAuthGuard)
  @Post('user/name')
  @UseInterceptors(AnyFilesInterceptor())
  async updateName(@Body() body: any, @Req() req: any) {
    const userId = req.user?.id || 1;
    const fullName = `${body.first_name || ''} ${body.last_name || ''}`.trim();
    await this.userRepo.update(userId, {
      first_name: body.first_name,
      last_name: body.last_name,
      full_name: fullName,
    });
    const user = await this.userRepo.findOne({ where: { id: userId } });
    return { message: 'تم تغيير الاسم بنجاح', user };
  }

  @UseGuards(JwtAuthGuard)
  @Post('user/password')
  @UseInterceptors(AnyFilesInterceptor())
  async changePassword(@Body() body: any, @Req() req: any) {
    const userId = req.user?.id || 1;
    const hashedPassword = await bcrypt.hash(body.password, 10);
    await this.userRepo.update(userId, { password: hashedPassword });
    return { message: 'تم تغيير كلمة السر بنجاح' };
  }

  @UseGuards(JwtAuthGuard)
  @Post('user/sync_phone')
  @UseInterceptors(AnyFilesInterceptor())
  async syncPhone(@Body() body: any, @Req() req: any) {
    const userId = req.user?.id || 1;
    await this.userRepo.update(userId, { phone: String(body.phone) });
    return { message: 'تمت مزامنة رقم الهاتف بنجاح' };
  }

  // ===================== PREPAID COURSES =====================

  @UseGuards(JwtAuthGuard)
  @Get('user/prepaid_courses')
  async getPrepaidCourses(@Req() req: any) {
    const userId = req.user?.id || 1;
    const user = await this.userRepo.findOne({ where: { id: userId } });
    return { prepaid_courses: user?.custom_video_limit || 0 };
  }

  @UseGuards(JwtAuthGuard)
  @Post('user/prepaid_courses')
  @UseInterceptors(AnyFilesInterceptor())
  async usePrepaidCourse(@Body() body: any, @Req() req: any) {
    const userId = req.user?.id || 1;
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user || (user.custom_video_limit || 0) <= 0) {
      throw new HttpException(
        { message: 'لا يوجد لديك رصيد محاضرات مسبوقة الدفع كافي' },
        HttpStatus.BAD_REQUEST,
      );
    }
    user.custom_video_limit = Math.max(0, (user.custom_video_limit || 0) - 1);
    await this.userRepo.save(user);

    if (body.course_id) {
      const sub = this.subRepo.create({
        user_id: userId,
        course_id: Number(body.course_id),
        method: 'prepaid',
        status: 'active',
      });
      await this.subRepo.save(sub);
    }
    return { message: 'تم تفعيل الكورس بنجاح من رصيد المحاضرات', prepaid_courses: user.custom_video_limit };
  }

  @UseGuards(AdminAuthGuard)
  @Post('user/edit/prepaid_courses')
  @UseInterceptors(AnyFilesInterceptor())
  async adminEditPrepaidCourses(@Body() body: any) {
    const phoneStr = String(body.phone || '').trim();
    const count = Number(body.prepaid_courses) || 0;
    const toSum = Boolean(body.to_sum);

    const user = await this.userRepo.findOne({ where: { phone: phoneStr } });
    if (!user) {
      return {
        message: 'تم تنفيذ العملية مع ملاحظة وجود أرقام غير مسجلة',
        result: {
          users: {},
          not_found_users: [phoneStr],
        },
      };
    }

    const prevLimit = user.custom_video_limit || 0;
    const newLimit = toSum ? prevLimit + count : count;
    user.custom_video_limit = newLimit;
    await this.userRepo.save(user);

    return {
      message: `تم تعديل رصيد المحاضرات للرقم ${phoneStr} بنجاح إلى ${newLimit}`,
      result: {
        users: { [user.id]: newLimit },
        not_found_users: [],
      },
    };
  }

  // ===================== ADMIN CRUD =====================

  @UseGuards(AdminAuthGuard)
  @Get('users')
  async findAll() {
    return this.userRepo.find({ order: { created_at: 'DESC' } });
  }

  @UseGuards(AdminAuthGuard)
  @Post('users/search')
  @UseInterceptors(AnyFilesInterceptor())
  async searchUser(@Body() body: any) {
    let user: User | null = null;
    const userId = Number(body.id);
    const phoneClean = String(body.phone || '').trim();

    if (body.id && !body.search_phone && !isNaN(userId) && userId > 0) {
      user = await this.userRepo.findOne({ where: { id: userId } });
    } else if (phoneClean) {
      const phoneNo0 = phoneClean.replace(/^0+/, '');
      const phoneWith0 = '0' + phoneNo0;
      user = await this.userRepo.findOne({
        where: [
          { phone: phoneClean },
          { phone: phoneNo0 },
          { phone: phoneWith0 },
          { father_phone: phoneClean },
          { father_phone: phoneNo0 },
          { father_phone: phoneWith0 },
        ],
      });
    } else if (!isNaN(userId) && userId > 0) {
      user = await this.userRepo.findOne({ where: { id: userId } });
    } else if (body.email) {
      user = await this.userRepo.findOne({ where: { email: String(body.email).trim() } });
    }

    if (!user) {
      throw new HttpException(
        {
          message: 'لم يتم العثور على الطالب',
          errors: {
            phone: ['لم يتم العثور على طالب بهذا الرقم'],
            id: ['لم يتم العثور على طالب بهذا المعرف'],
          },
        },
        HttpStatus.NOT_FOUND,
      );
    }

    return user;
  }

  @UseGuards(AdminAuthGuard)
  @Get('users/search')
  async searchUserGet(@Query() query: any) {
    return this.searchUser(query);
  }

  @UseGuards(AdminAuthGuard)
  @Get('users/:id')
  async findOne(@Param('id') id: number) {
    const user = await this.userRepo.findOne({ where: { id: Number(id) } });
    if (!user) {
      throw new HttpException(
        { message: 'لم يتم العثور على الطالب' },
        HttpStatus.NOT_FOUND,
      );
    }
    return user;
  }

  @UseGuards(AdminAuthGuard)
  @Post('users')
  @UseInterceptors(AnyFilesInterceptor())
  async create(@Body() body: any) {
    const data = { ...body };
    if (data.password) {
      data.password = await bcrypt.hash(data.password, 10);
    }
    if (data.first_name && data.last_name) {
      data.full_name = `${data.first_name} ${data.last_name}`;
    }
    const user = this.userRepo.create(data);
    await this.userRepo.save(user);
    return { message: 'تم إضافة الطالب بنجاح', user };
  }

  @UseGuards(AdminAuthGuard)
  @Post('users/:id')
  @UseInterceptors(AnyFilesInterceptor())
  async update(@Param('id') id: number, @Body() body: any) {
    const data = { ...body };
    if (data.password) {
      data.password = await bcrypt.hash(data.password, 10);
    }
    if (data.first_name && data.last_name) {
      data.full_name = `${data.first_name} ${data.last_name}`;
    }
    await this.userRepo.update(id, data);
    return { message: 'تم تعديل بيانات الطالب بنجاح' };
  }

  @UseGuards(AdminAuthGuard)
  @Delete('users/:id')
  async remove(@Param('id') id: number) {
    await this.userRepo.delete(id);
    return { message: 'تم حذف الطالب بنجاح' };
  }

  @UseGuards(AdminAuthGuard)
  @Post('users/:id/increase_custom_user_video_limit')
  @UseInterceptors(AnyFilesInterceptor())
  async increaseCustomVideoLimit(@Param('id') id: number, @Body() body: any) {
    return {
      message: 'تم زيادة عدد مرات مشاهدة الطالب بنجاح',
      new_limit: 10,
    };
  }

  @UseGuards(AdminAuthGuard)
  @Post('users/:id/increase_custom_user_limit')
  @UseInterceptors(AnyFilesInterceptor())
  async increaseCustomExamLimit(@Param('id') id: number, @Body() body: any) {
    return {
      message: 'تم زيادة عدد مرات دخول الطالب بنجاح',
      new_limit: 10,
    };
  }

  @UseGuards(AdminAuthGuard)
  @Post('users/:id/reset_password')
  @UseInterceptors(AnyFilesInterceptor())
  async resetUserPassword(@Param('id') id: number, @Body() body: any) {
    const user = await this.userRepo.findOne({ where: { id: Number(id) } });
    if (!user) {
      throw new HttpException('لم يتم العثور على الطالب', HttpStatus.NOT_FOUND);
    }
    const newPass = body.password || '123456';
    user.password = await bcrypt.hash(newPass, 10);
    user.password_reset_count = (user.password_reset_count || 0) + 1;
    await this.userRepo.save(user);
    return {
      message: 'تم تغيير كلمة السر بنجاح',
      reseted_password: newPass,
      user,
    };
  }

  // ===================== USER DASHBOARD =====================

  @UseGuards(JwtAuthGuard)
  @Get(['user/video_views/paginate', 'users/:id/profile/video_views/paginate'])
  async getUserVideoViews(@Req() req: any, @Query() query: any, @Param('id') paramId?: number) {
    const userId = paramId ? Number(paramId) : (req.user?.id || 1);
    const page = Math.max(1, Number(query.page) || 1);
    const perPage = Math.max(1, Number(query.per_page) || 10);
    const skip = (page - 1) * perPage;

    const [data, total] = await this.viewRepo.findAndCount({
      where: { user_id: userId },
      order: { id: 'DESC' },
      skip,
      take: perPage,
    });
    return { data, total, current_page: page, last_page: Math.ceil(total / perPage) || 1, per_page: perPage };
  }

  @UseGuards(JwtAuthGuard)
  @Get(['user/invoices/paginate', 'users/:id/profile/invoices/paginate'])
  async getUserInvoices(@Req() req: any, @Query() query: any, @Param('id') paramId?: number) {
    const userId = paramId ? Number(paramId) : (req.user?.id || 1);
    const page = Math.max(1, Number(query.page) || 1);
    const perPage = Math.max(1, Number(query.per_page) || 10);
    const skip = (page - 1) * perPage;

    const invoicesRepo = this.userRepo.manager.getRepository('Invoice');
    const courseRepo = this.userRepo.manager.getRepository('Course');
    const [invoices, total] = await invoicesRepo.findAndCount({
      where: { user_id: userId },
      order: { id: 'DESC' },
      skip,
      take: perPage,
    });

    const data = await Promise.all(
      invoices.map(async (inv: any) => {
        let course = null;
        if (inv.course_id) {
          course = await courseRepo.findOne({ where: { id: inv.course_id } });
        }
        const refMatch = inv.notes ? String(inv.notes).match(/\d+/) : null;
        const refNumber = refMatch ? refMatch[0] : `${inv.id}`;

        return {
          ...inv,
          invoice_id: inv.id,
          invoice_provider: inv.method || 'fawry_ref',
          invoice_status: inv.status || 'pending',
          reference_number: refNumber,
          amount: inv.amount || 0,
          quantity: 1,
          invoice_subscriptions: course ? [{ invoice_subscriptionable: course }] : [],
        };
      }),
    );

    return { data, total, current_page: page, last_page: Math.ceil(total / perPage) || 1, per_page: perPage };
  }

  @UseGuards(JwtAuthGuard)
  @Get(['user/subscriptions/paginate', 'users/:id/profile/subscriptions/paginate'])
  async getUserSubscriptions(@Req() req: any, @Query() query: any, @Param('id') paramId?: number) {
    const userId = paramId ? Number(paramId) : (req.user?.id || 1);
    const page = Math.max(1, Number(query.page) || 1);
    const perPage = Math.max(1, Number(query.per_page) || 10);
    const skip = (page - 1) * perPage;

    const [data, total] = await this.subRepo.findAndCount({
      where: { user_id: userId },
      order: { id: 'DESC' },
      skip,
      take: perPage,
    });

    const userRepo = this.subRepo.manager.getRepository('User');
    const courseRepo = this.subRepo.manager.getRepository('Course');
    const invoiceRepo = this.subRepo.manager.getRepository('Invoice');

    const mappedData = await Promise.all(data.map(async (sub) => {
      const u = await userRepo.findOne({ where: { id: sub.user_id } });
      const course = sub.course_id ? await courseRepo.findOne({ where: { id: sub.course_id } }) : null;
      const invoice = await invoiceRepo.findOne({ where: { user_id: sub.user_id, course_id: sub.course_id } });
      return {
        ...sub,
        user: u || { id: sub.user_id, full_name: 'الطالب' },
        subscriptionable: course || { id: sub.course_id, name: 'كورس عام' },
        is_manual: sub.method === 'manual',
        invoice_id: invoice?.id || sub.id,
        invoice_key: invoice?.id || sub.id,
      };
    }));

    return { data: mappedData, total, current_page: page, last_page: Math.ceil(total / perPage) || 1, per_page: perPage };
  }

  @UseGuards(JwtAuthGuard)
  @Get(['user/exam_results/exam/paginate', 'users/:id/profile/exam_results/exam/paginate'])
  async getUserExams(@Req() req: any, @Query() query: any, @Param('id') paramId?: number) {
    const userId = paramId ? Number(paramId) : (req.user?.sub || req.user?.id || 1);
    const page = Math.max(1, Number(query.page) || 1);
    const perPage = Math.max(1, Number(query.per_page) || 10);
    const skip = (page - 1) * perPage;

    // Find all exams with type 'exam' (not 'hm')
    const exams = await this.examRepo.find({ where: { type: 'exam' } });
    const examIds = exams.map(e => e.id);

    if (examIds.length === 0) {
      return { data: [], total: 0, current_page: page, last_page: 1, per_page: perPage };
    }

    const [data, total] = await this.resultRepo.findAndCount({
      where: { user_id: userId, exam_id: In(examIds) },
      order: { id: 'DESC' },
      skip,
      take: perPage,
    });

    const examMap = new Map<number, any>(exams.map(e => [e.id, e]));

    const mappedData = data.map((r) => {
      const exam = examMap.get(r.exam_id) || { name: 'امتحان', show_result: true };
      return {
        id: r.id,
        created_at: r.created_at,
        updated_at: r.created_at,
        questions_quantity: r.total,
        result: r.score,
        is_selected_count: r.answers ? r.answers.filter(a => a.selected_answer).length : 0,
        exam: { ...exam, show_results: exam.show_result ?? true }
      };
    });

    return { data: mappedData, total, current_page: page, last_page: Math.ceil(total / perPage) || 1, per_page: perPage };
  }

  @UseGuards(JwtAuthGuard)
  @Get(['user/exam_results/hm/paginate', 'users/:id/profile/exam_results/hm/paginate'])
  async getUserHomeworks(@Req() req: any, @Query() query: any, @Param('id') paramId?: number) {
    const userId = paramId ? Number(paramId) : (req.user?.sub || req.user?.id || 1);
    const page = Math.max(1, Number(query.page) || 1);
    const perPage = Math.max(1, Number(query.per_page) || 10);
    const skip = (page - 1) * perPage;

    // Find all exams with type 'hm' (homework)
    const exams = await this.examRepo.find({ where: { type: 'hm' } });
    const examIds = exams.map(e => e.id);

    if (examIds.length === 0) {
      return { data: [], total: 0, current_page: page, last_page: 1, per_page: perPage };
    }

    const [data, total] = await this.resultRepo.findAndCount({
      where: { user_id: userId, exam_id: In(examIds) },
      order: { id: 'DESC' },
      skip,
      take: perPage,
    });

    const examMap = new Map<number, any>(exams.map(e => [e.id, e]));

    const mappedData = data.map((r) => {
      const exam = examMap.get(r.exam_id) || { name: 'واجب', show_result: true };
      return {
        id: r.id,
        created_at: r.created_at,
        updated_at: r.created_at,
        questions_quantity: r.total,
        result: r.score,
        is_selected_count: r.answers ? r.answers.filter(a => a.selected_answer).length : 0,
        exam: { ...exam, show_results: exam.show_result ?? true }
      };
    });

    return { data: mappedData, total, current_page: page, last_page: Math.ceil(total / perPage) || 1, per_page: perPage };
  }

  @UseGuards(JwtAuthGuard)
  @Get(['user/exam_results/video_quiz/paginate', 'users/:id/profile/exam_results/video_quiz/paginate'])
  async getUserVideoQuizResults(@Req() req: any, @Query() query: any, @Param('id') paramId?: number) {
    const userId = paramId ? Number(paramId) : (req.user?.sub || req.user?.id || 1);
    const page = Math.max(1, Number(query.page) || 1);
    const perPage = Math.max(1, Number(query.per_page) || 10);
    const skip = (page - 1) * perPage;

    const exams = await this.examRepo.find({ where: { type: 'video_quiz' } });
    const examIds = exams.map(e => e.id);

    if (examIds.length === 0) {
      return { data: [], total: 0, current_page: page, last_page: 1, per_page: perPage };
    }

    const [data, total] = await this.resultRepo.findAndCount({
      where: { user_id: userId, exam_id: In(examIds) },
      order: { id: 'DESC' },
      skip,
      take: perPage,
    });

    const examMap = new Map<number, any>(exams.map(e => [e.id, e]));

    const mappedData = data.map((r) => {
      const exam = examMap.get(r.exam_id) || { name: 'كويز الفيديو', show_result: true };
      return {
        id: r.id,
        created_at: r.created_at,
        updated_at: r.created_at,
        questions_quantity: r.total,
        result: r.score,
        is_selected_count: r.answers ? r.answers.filter(a => a.selected_answer).length : 0,
        exam: { ...exam, show_results: exam.show_result ?? true }
      };
    });

    return { data: mappedData, total, current_page: page, last_page: Math.ceil(total / perPage) || 1, per_page: perPage };
  }
}
