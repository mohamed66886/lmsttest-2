import { AnyFilesInterceptor, FileInterceptor } from '@nestjs/platform-express';
import { Controller, Post, Body, Get, Req, UseGuards, Res, UseInterceptors, UploadedFile } from '@nestjs/common';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './guards';
import { Response } from 'express';

@Controller()
export class AuthController {
  constructor(private authService: AuthService) {}

  // CSRF dummy endpoint (Laravel Sanctum compatibility)
  @Get('sanctum/csrf-cookie')
  csrfCookie(@Res() res: Response) {
    res.cookie('XSRF-TOKEN', 'nestjs-csrf-token', {
      httpOnly: false,
      sameSite: 'lax',
    });
    return res.status(204).send();
  }

  @Get('api/admin_pages_allow')
  async getAdminPagesAllow() {
    return [
      'home', 'updates', 'analytics', 'manual_payment_info', 'insert_auto',
      'insert_autos', 'user_prepaid_courses', 'manual_charge_wallet',
      'divide_admin_users', 'login_tokens', 'logout_tokens', 'categories',
      'create_category', 'admins', 'create_admin', 'users', 'create_user',
      'divisions', 'create_division', 'coupons', 'create_coupon', 'courses',
      'create_course', 'sections', 'create_section', 'videos', 'create_video',
      'books', 'create_book', 'exams', 'create_exam', 'partitions',
      'create_partition', 'questions', 'create_question', 'subscriptions',
      'unsubscriptions', 'manual_unsubscription', 'invoices', 'departments',
      'create_department', 'subjects', 'create_subject', 'teachers',
      'create_teacher', 'community_categories', 'create_community_category',
      'global_notifications', 'create_global_notification', 'wallet',
      'wallet_records',
      
      // Frontend-specific 'to' paths for Add/Edit pages
      'course', 'section', 'video', 'book', 'exam', 'partition', 'question', 
      'question_insert_auto', 'add_user', 'division', 'department', 'subject', 
      'teacher', 'teacher_statistics', 'coupon', 'course_sections_editing_page', 
      'course_sections_duplicating', 'manual_subscription', 'unsubscribe', 
      'user_profile', 'account_requests', 'center_users', 'admin_users',
      'global_notification', 'community_category_editing', 'video_statistics',
      'exam_statistics', 'exam_results', 'hm_results'
    ];
  }

  // ===================== USER AUTH =====================

  @Post('api/auth/register')
  @UseInterceptors(
    FileInterceptor('birth_certificate', {
      storage: diskStorage({
        destination: './uploads/birth_certificates',
        filename: (req, file, cb) => {
          const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
          cb(null, `birth_certificate-${uniqueSuffix}${extname(file.originalname)}`);
        },
      }),
    }),
  )
  async register(@Body() body: any, @Req() req: any, @UploadedFile() file: any) {
    if (file) {
      body.birth_certificate_url = `uploads/birth_certificates/${file.filename}`;
    }
    return this.authService.registerUser(body, req.headers['user-agent'], req.ip);
  }

  @Post('api/auth/login')
  @UseInterceptors(AnyFilesInterceptor())
  async login(@Body() body: any, @Req() req: any) {
    return this.authService.loginUser(body, req.headers['user-agent'], req.ip);
  }

  @UseGuards(JwtAuthGuard)
  @Post('api/auth/logout')
  @UseInterceptors(AnyFilesInterceptor())
  async logout(@Req() req: any) {
    console.log("LOGOUT CALLED! req.user =", req.user);
    const userId = req.user?.id || null;
    return this.authService.logoutUser(userId);
  }

  // ===================== ADMIN AUTH =====================

  @Post('api/auth/admin/login')
  @UseInterceptors(AnyFilesInterceptor())
  async adminLogin(@Body() body: any) {
    return this.authService.loginAdmin(body);
  }

  @Post('api/auth/admin/logout')
  @UseInterceptors(AnyFilesInterceptor())
  async adminLogout() {
    return this.authService.logoutAdmin();
  }

  // ===================== TEACHER AUTH =====================

  @Post('api/auth/teacher/login')
  @UseInterceptors(AnyFilesInterceptor())
  async teacherLogin(@Body() body: any) {
    return this.authService.loginTeacher(body);
  }

  @Post('api/auth/teacher/logout')
  @UseInterceptors(AnyFilesInterceptor())
  async teacherLogout() {
    return this.authService.logoutTeacher();
  }

  // ===================== CENTER AUTH =====================

  @Post('api/auth/center-login')
  @UseInterceptors(AnyFilesInterceptor())
  async centerLogin(@Body() body: any, @Req() req: any) {
    return this.authService.registerUser({
      ...body,
      is_center: true,
    }, req.headers['user-agent'], req.ip);
  }
}
