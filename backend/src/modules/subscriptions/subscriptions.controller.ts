import { AnyFilesInterceptor } from '@nestjs/platform-express';
import { Controller, Get, Post, Delete, Body, Param, UseGuards, Req, UseInterceptors } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Subscription } from '../../entities/subscription.entity';
import { Course } from '../../entities/course.entity';
import { User } from '../../entities/user.entity';
import { AdminAuthGuard, JwtAuthGuard } from '../../auth/guards';

@Controller('api')
export class SubscriptionsController {
  constructor(
    @InjectRepository(Subscription) private subRepo: Repository<Subscription>,
    @InjectRepository(Course) private courseRepo: Repository<Course>,
    @InjectRepository(User) private userRepo: Repository<User>,
  ) {}

  @UseGuards(AdminAuthGuard)
  @Get('subscriptions')
  async findAll() {
    return this.subRepo.find({ order: { created_at: 'DESC' } });
  }

  @UseGuards(AdminAuthGuard)
  @Post('subscriptions')
  @UseInterceptors(AnyFilesInterceptor())
  async create(@Body() body: any) {
    const rawPhones = String(body.phone || '').trim();

    // Fallback for single subscription (user_id and course_id directly without phone)
    if (!rawPhones && body.user_id && body.course_id) {
      const sub = this.subRepo.create({
        user_id: Number(body.user_id),
        course_id: Number(body.course_id),
        method: body.method || 'manual',
        status: 'active',
      });
      await this.subRepo.save(sub);

      await this.courseRepo.increment({ id: Number(body.course_id) }, 'subscription_count', 1);

      return {
        message: 'تم الاشتراك بنجاح',
        subscription: sub,
        result: {
          users: {
            [body.user_id]: {
              phone: '',
              name: '',
              successful: { [body.course_id]: 'تم الاشتراك' },
              duplicated: {},
            },
          },
          not_found_users: [],
        },
      };
    }

    // Determine target courses
    let courses: Course[] = [];
    const isPlatform = body.platform_subscription === true || body.platform_subscription === 'true';
    const isAll = body.is_all === true || body.is_all === 'true';

    if (isPlatform) {
      courses = await this.courseRepo.find();
    } else if (isAll) {
      if (body.year) {
        courses = await this.courseRepo.find({ where: { year: Number(body.year) } });
      } else {
        courses = await this.courseRepo.find();
      }
    } else if (body.subscription_type === 'subject_teacher') {
      const where: any = {};
      if (body.subject_id) where.subject_id = Number(body.subject_id);
      if (body.teacher_id) where.teacher_id = Number(body.teacher_id);
      if (body.year) where.year = Number(body.year);
      courses = await this.courseRepo.find({ where });
    } else {
      let courseIds: number[] = [];
      if (Array.isArray(body.course_id)) {
        courseIds = body.course_id.map((id: any) => Number(id)).filter((id: number) => !isNaN(id) && id > 0);
      } else if (body.course_id !== undefined && body.course_id !== null && body.course_id !== '') {
        courseIds = String(body.course_id)
          .split(/[\s,]+/)
          .map((id: string) => Number(id))
          .filter((id: number) => !isNaN(id) && id > 0);
      }

      if (courseIds.length > 0) {
        courses = await this.courseRepo.findBy({ id: In(courseIds) });
      }
    }

    const phones = rawPhones.split(/[\s,]+/).filter((p) => p.trim() !== '');
    const usersMap: Record<string, any> = {};
    const notFoundUsers: string[] = [];

    const isPermanent =
      body.permanent === true ||
      body.permanent === 'true' ||
      body.permanent === 1 ||
      body.permanent === '1';
    const expiresAt = isPermanent ? null : body.valid_to ? new Date(body.valid_to) : null;

    for (let phone of phones) {
      phone = phone.trim();
      const phoneWithoutZero = phone.replace(/^0+/, '');
      const phoneWithZero = '0' + phoneWithoutZero;

      const user = await this.userRepo
        .createQueryBuilder('user')
        .where('user.phone = :p1 OR user.phone = :p2', {
          p1: phoneWithZero,
          p2: phoneWithoutZero,
        })
        .getOne();

      if (!user) {
        notFoundUsers.push(phone);
        continue;
      }

      const userName =
        user.full_name ||
        [user.first_name, user.second_name, user.third_name, user.last_name]
          .filter(Boolean)
          .join(' ') ||
        user.phone;

      const userEntry: {
        phone: string;
        name: string;
        successful: Record<number, string>;
        duplicated: Record<number, string>;
      } = {
        phone: user.phone,
        name: userName,
        successful: {},
        duplicated: {},
      };

      for (const course of courses) {
        const existingSub = await this.subRepo.findOne({
          where: { user_id: user.id, course_id: course.id },
        });

        if (existingSub && existingSub.status === 'active') {
          userEntry.duplicated[course.id] = course.name;
        } else {
          if (existingSub) {
            existingSub.status = 'active';
            existingSub.method = body.method || 'manual';
            existingSub.expires_at = expiresAt;
            await this.subRepo.save(existingSub);
          } else {
            const newSub = this.subRepo.create({
              user_id: user.id,
              course_id: course.id,
              teacher_id: course.teacher_id,
              subject_id: course.subject_id,
              method: body.method || 'manual',
              status: 'active',
              expires_at: expiresAt,
            });
            await this.subRepo.save(newSub);
          }

          await this.courseRepo.increment({ id: course.id }, 'subscription_count', 1);
          userEntry.successful[course.id] = course.name;
        }
      }

      usersMap[user.id] = userEntry;
    }

    const allFound = notFoundUsers.length === 0;
    return {
      message: allFound
        ? 'تم تفعيل الاشتراك بنجاح'
        : 'تم تنفيذ العملية مع ملاحظة وجود أرقام غير مسجلة',
      result: {
        users: usersMap,
        not_found_users: notFoundUsers,
      },
    };
  }

  @UseGuards(AdminAuthGuard)
  @Post('unsubscriptions')
  @UseInterceptors(AnyFilesInterceptor())
  async unsubscribe(@Body() body: any) {
    const rawPhones = String(body.phone || '').trim();

    // Fallback for single unsubscription
    if (!rawPhones && body.user_id && body.course_id) {
      await this.subRepo.update(
        { user_id: Number(body.user_id), course_id: Number(body.course_id) },
        { status: 'cancelled' },
      );
      return {
        message: 'تم إلغاء الإشتراك بنجاح',
        result: {
          users: {},
          not_found_users: [],
        },
      };
    }

    // Determine target courses to unsubscribe from
    let courses: Course[] = [];
    const isAll = body.is_all === true || body.is_all === 'true';

    if (isAll) {
      if (body.year) {
        courses = await this.courseRepo.find({ where: { year: Number(body.year) } });
      } else {
        courses = await this.courseRepo.find();
      }
    } else {
      let courseIds: number[] = [];
      if (Array.isArray(body.course_id)) {
        courseIds = body.course_id.map((id: any) => Number(id)).filter((id: number) => !isNaN(id) && id > 0);
      } else if (body.course_id !== undefined && body.course_id !== null && body.course_id !== '') {
        courseIds = String(body.course_id)
          .split(/[\s,]+/)
          .map((id: string) => Number(id))
          .filter((id: number) => !isNaN(id) && id > 0);
      }

      if (courseIds.length > 0) {
        courses = await this.courseRepo.findBy({ id: In(courseIds) });
      }
    }

    const phones = rawPhones.split(/[\s,]+/).filter((p) => p.trim() !== '');
    const usersMap: Record<string, any> = {};
    const notFoundUsers: string[] = [];

    for (let phone of phones) {
      phone = phone.trim();
      const phoneWithoutZero = phone.replace(/^0+/, '');
      const phoneWithZero = '0' + phoneWithoutZero;

      const user = await this.userRepo
        .createQueryBuilder('user')
        .where('user.phone = :p1 OR user.phone = :p2', {
          p1: phoneWithZero,
          p2: phoneWithoutZero,
        })
        .getOne();

      if (!user) {
        notFoundUsers.push(phone);
        continue;
      }

      const userName =
        user.full_name ||
        [user.first_name, user.second_name, user.third_name, user.last_name]
          .filter(Boolean)
          .join(' ') ||
        user.phone;

      const userEntry: {
        phone: string;
        name: string;
        successful: Record<number, string>;
        duplicated: Record<number, string>;
      } = {
        phone: user.phone,
        name: userName,
        successful: {},
        duplicated: {},
      };

      for (const course of courses) {
        const existingSub = await this.subRepo.findOne({
          where: { user_id: user.id, course_id: course.id, status: 'active' },
        });

        if (existingSub) {
          existingSub.status = 'cancelled';
          await this.subRepo.save(existingSub);

          if (course.subscription_count && course.subscription_count > 0) {
            await this.courseRepo.decrement({ id: course.id }, 'subscription_count', 1);
          }
          userEntry.successful[course.id] = course.name;
        } else {
          // not subscribed to this course
          userEntry.duplicated[course.id] = course.name;
        }
      }

      usersMap[user.id] = userEntry;
    }

    const allFound = notFoundUsers.length === 0;
    return {
      message: allFound
        ? 'تم إلغاء الاشتراك بنجاح'
        : 'تم تنفيذ العملية مع ملاحظة وجود أرقام غير مسجلة',
      result: {
        users: usersMap,
        not_found_users: notFoundUsers,
      },
    };
  }
}

