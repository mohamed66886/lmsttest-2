import { Controller, Get, Query } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between } from 'typeorm';
import { User } from '../../entities/user.entity';
import { Subscription } from '../../entities/subscription.entity';
import { Invoice } from '../../entities/invoice.entity';
import { VideoView } from '../../entities/exam-result.entity';

@Controller('api')
export class StatisticsController {
  constructor(
    @InjectRepository(User) private userRepo: Repository<User>,
    @InjectRepository(Subscription) private subRepo: Repository<Subscription>,
    @InjectRepository(Invoice) private invoiceRepo: Repository<Invoice>,
    @InjectRepository(VideoView) private viewRepo: Repository<VideoView>,
  ) {}

  // Helper to generate dynamic days array (last N days or range)
  private getDaysList(startDate?: string, endDate?: string): string[] {
    const dates: string[] = [];
    const end = endDate ? new Date(endDate) : new Date();
    const start = startDate ? new Date(startDate) : new Date(Date.now() - 6 * 24 * 60 * 60 * 1000);

    const curr = new Date(start);
    while (curr <= end) {
      const year = curr.getFullYear();
      const month = String(curr.getMonth() + 1).padStart(2, '0');
      const day = String(curr.getDate()).padStart(2, '0');
      dates.push(`${year}-${month}-${day}`);
      curr.setDate(curr.getDate() + 1);
    }
    return dates.length > 0 ? dates : [new Date().toISOString().split('T')[0]];
  }

  @Get('statistic/number-of-days')
  async getNumberOfDays(@Query() query: any) {
    const days = this.getDaysList(query.start_date, query.end_date);
    return { data: days };
  }

  @Get('statistic/users-count')
  async getUsersCount(@Query() query: any) {
    const days = this.getDaysList(query.start_date, query.end_date);
    const counts = await Promise.all(
      days.map(async (d) => {
        const dayStart = new Date(`${d}T00:00:00.000Z`);
        const dayEnd = new Date(`${d}T23:59:59.999Z`);
        return this.userRepo.count({
          where: { created_at: Between(dayStart, dayEnd) },
        });
      }),
    );
    return { data: counts };
  }

  @Get('statistic/video-views-count')
  async getVideoViewsCount(@Query() query: any) {
    const days = this.getDaysList(query.start_date, query.end_date);
    const counts = await Promise.all(
      days.map(async (d) => {
        const dayStart = new Date(`${d}T00:00:00.000Z`);
        const dayEnd = new Date(`${d}T23:59:59.999Z`);
        return this.viewRepo.count({
          where: { created_at: Between(dayStart, dayEnd) },
        });
      }),
    );
    return { data: counts };
  }

  @Get('statistic/over-five-minutes-video-views-count')
  async getOverFiveMinViewsCount(@Query() query: any) {
    const days = this.getDaysList(query.start_date, query.end_date);
    const counts = await Promise.all(
      days.map(async (d) => {
        const dayStart = new Date(`${d}T00:00:00.000Z`);
        const dayEnd = new Date(`${d}T23:59:59.999Z`);
        return this.viewRepo.count({
          where: { created_at: Between(dayStart, dayEnd) },
        });
      }),
    );
    return { data: counts };
  }

  @Get('statistic/subscriptions-count')
  async getSubscriptionsCount(@Query() query: any) {
    const days = this.getDaysList(query.start_date, query.end_date);
    const counts = await Promise.all(
      days.map(async (d) => {
        const dayStart = new Date(`${d}T00:00:00.000Z`);
        const dayEnd = new Date(`${d}T23:59:59.999Z`);
        return this.subRepo.count({
          where: { created_at: Between(dayStart, dayEnd) },
        });
      }),
    );
    return { data: counts };
  }

  @Get('statistic/invoices-count')
  async getInvoicesCount(@Query() query: any) {
    const days = this.getDaysList(query.start_date, query.end_date);
    const counts = await Promise.all(
      days.map(async (d) => {
        const dayStart = new Date(`${d}T00:00:00.000Z`);
        const dayEnd = new Date(`${d}T23:59:59.999Z`);
        return this.invoiceRepo.count({
          where: { created_at: Between(dayStart, dayEnd) },
        });
      }),
    );
    return { data: counts };
  }

  @Get('statistic/paid-invoices-count')
  async getPaidInvoicesCount(@Query() query: any) {
    const days = this.getDaysList(query.start_date, query.end_date);
    const counts = await Promise.all(
      days.map(async (d) => {
        const dayStart = new Date(`${d}T00:00:00.000Z`);
        const dayEnd = new Date(`${d}T23:59:59.999Z`);
        return this.invoiceRepo.count({
          where: {
            created_at: Between(dayStart, dayEnd),
            status: 'paid',
          },
        });
      }),
    );
    return { data: counts };
  }

  @Get('statistic/user-years-count')
  async getUserYearsCount() {
    const y1 = await this.userRepo.count({ where: { year: 1 } });
    const y2 = await this.userRepo.count({ where: { year: 2 } });
    const y3 = await this.userRepo.count({ where: { year: 3 } });
    return { data: [y1, y2, y3] };
  }

  // Teacher admin statistics
  @Get('teacher_admin_panel/teacher/statistics/subscriptions-count')
  async getTeacherSubCount(@Query() query: any) {
    return this.getSubscriptionsCount(query);
  }

  @Get('teacher_admin_panel/teacher/statistics/invoices-count')
  async getTeacherInvCount(@Query() query: any) {
    return this.getInvoicesCount(query);
  }

  @Get('teacher_admin_panel/teacher/statistics/paid-invoices-count')
  async getTeacherPaidInvCount(@Query() query: any) {
    return this.getPaidInvoicesCount(query);
  }

  @Get('teacher_admin_panel/teacher/statistics/user-years-count')
  async getTeacherYearsCount() {
    return this.getUserYearsCount();
  }

  // Paginated stats for tables
  @Get('courses/:course_id/videos/:video_id/statistics/paginate')
  async getVideoStatsPaginate() {
    return { data: [], current_page: 1, last_page: 1, total: 0 };
  }

  @Get('courses/:course_id/exams/:exam_id/statistics/paginate')
  async getExamStatsPaginate() {
    return { data: [], current_page: 1, last_page: 1, total: 0 };
  }
}
