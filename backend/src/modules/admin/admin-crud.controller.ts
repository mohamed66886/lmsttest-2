import { AnyFilesInterceptor } from '@nestjs/platform-express';
import { Controller, Get, Delete, Param, Query, Post, UseInterceptors, Req } from '@nestjs/common';
import { DataSource, MoreThanOrEqual, In } from 'typeorm';

function formatIsoDate(d: any): string {
  if (!d) return new Date().toISOString();
  if (d instanceof Date) return d.toISOString();
  const str = String(d).replace(' ', 'T');
  const parsed = new Date(str);
  return isNaN(parsed.getTime()) ? new Date().toISOString() : parsed.toISOString();
}

@Controller('api')
export class AdminCrudController {
  constructor(private dataSource: DataSource) {
    this.ensureColumnsExist();
  }

  private async ensureColumnsExist() {
    try {
      await this.dataSource.query("UPDATE books SET source = 'uploads/books/python-ai-unit1.pdf' WHERE id = 1 OR source LIKE '%dummy.pdf%'");
      await this.dataSource.query("UPDATE books SET source = 'uploads/books/python-oop-unit2.pdf' WHERE id = 2");
      await this.dataSource.query("UPDATE books SET source = 'uploads/books/llm-prompt-guide.pdf' WHERE id = 3");
      await this.dataSource.query("UPDATE courses SET category_id = 1 WHERE category_id = 0 OR category_id IS NULL");
    } catch (e) { }
  }

  // Destroy token (Admin forced logout)
  @Post('tokens/:id/destroy')
  @UseInterceptors(AnyFilesInterceptor())
  async destroyToken(@Param('id') id: number) {
    try {
      const loginToken = await this.dataSource.getRepository('LoginToken').findOne({ where: { id } });
      if (loginToken) {
        const logoutRepo = this.dataSource.getRepository('LogoutToken');
        const logoutRecord = logoutRepo.create({
          user_id: loginToken.user_id,
          token: loginToken.token,
          device: loginToken.device,
          ip: loginToken.ip,
          browser: loginToken.browser,
          os: loginToken.os,
          type: 'admin',
        });
        await logoutRepo.save(logoutRecord);
        await this.dataSource.getRepository('LoginToken').delete(id);
      }
    } catch (e) { }
    return { message: 'تم تسجيل خروج الطالب بنجاح' };
  }

  // Helper method for pagination
  private async getPaginatedResponse(resource: string, query: any) {
    await this.ensureColumnsExist();

    const page = Math.max(1, Number(query.page) || 1);
    const perPage = Math.max(1, Number(query.per_page) || 10);
    const skip = (page - 1) * perPage;
    const sort = query.sort && query.sort !== 'undefined' ? query.sort : 'id';
    const order = (query.order || 'desc').toUpperCase() as 'ASC' | 'DESC';

    const entityMetadata = this.dataSource.entityMetadatas.find(
      (m) =>
        m.tableName === resource ||
        m.tableName === resource.replace(/-/g, '_') ||
        m.tableName === resource + 's',
    );

    if (!entityMetadata) {
      return { data: [], total: 0, current_page: page, last_page: 1, per_page: perPage };
    }

    try {
      // Special batch grouping for insert_autos table using raw SQL
      if (resource === 'insert_autos' || resource === 'insert_auto') {
        const allCodes: any[] = await this.dataSource.query(
          'SELECT * FROM insert_autos ORDER BY id ASC',
        );
        const batchMap = new Map<string, any[]>();

        for (const item of allCodes) {
          let bKey = item.batch_id;
          if (!bKey) {
            let timeMin = 'legacy';
            if (item.created_at) {
              const d = new Date(
                isNaN(Number(item.created_at))
                  ? item.created_at
                  : Number(item.created_at),
              );
              if (!isNaN(d.getTime())) {
                timeMin = `${d.getUTCFullYear()}-${d.getUTCMonth()}-${d.getUTCDate()}_${d.getUTCHours()}:${d.getUTCMinutes()}`;
              }
            }
            bKey = `auto_${item.type}_${item.course_id || item.value || 0}_${timeMin}`;
          }

          if (!batchMap.has(bKey)) {
            batchMap.set(bKey, []);
          }
          batchMap.get(bKey).push(item);
        }

        const courseRepo = this.dataSource.getRepository('Course');
        const groupedRows = [];

        for (const [bKey, codes] of batchMap.entries()) {
          const first = codes[0];
          const last = codes[codes.length - 1];

          let batchName = first.name;
          if (!batchName) {
            if (first.course_id) {
              const course = await courseRepo.findOne({ where: { id: first.course_id } });
              batchName = course ? `أكواد كورس: ${course.name}` : `أكواد كورس #${first.course_id}`;
            } else {
              batchName = `أكواد شحن محفظة (${first.value || 0} ج.م)`;
            }
          }

          groupedRows.push({
            id: first.id,
            name: batchName,
            quantity: codes.length,
            number_from: first.code,
            number_to: last.code,
            created_at: formatIsoDate(first.created_at),
          });
        }

        // Sort batches DESC by ID
        groupedRows.sort((a, b) => b.id - a.id);

        const totalBatches = groupedRows.length;
        const pagedData = groupedRows.slice(skip, skip + perPage);

        return {
          data: pagedData,
          total: totalBatches,
          current_page: page,
          last_page: Math.ceil(totalBatches / perPage) || 1,
          per_page: perPage,
        };
      }

      const repo = this.dataSource.getRepository(entityMetadata.target);
      const [data, total] = await repo.findAndCount({
        order: { [sort]: order } as any,
        skip,
        take: perPage,
      });

      // Special device_info, dates & counts mapping for login_tokens and logout_tokens
      if (resource === 'login_tokens' || resource === 'logout_tokens') {
        const userRepo = this.dataSource.getRepository('User');
        const logoutRepo = this.dataSource.getRepository('LogoutToken');

        for (const item of data as any[]) {
          const tokenUser = item.user_id
            ? await userRepo.findOne({ where: { id: item.user_id } })
            : null;
          item.tokenable = tokenUser || null;
          item.user = item.tokenable;

          // Format dates as valid ISO strings for Chrome & Safari date parsing
          item.last_used_at = formatIsoDate(item.updated_at || item.created_at);
          item.created_at = formatIsoDate(item.created_at);

          // Compute real logout counts from database
          if (item.user_id) {
            const today = new Date();
            today.setHours(0, 0, 0, 0);

            const thisWeek = new Date();
            thisWeek.setDate(thisWeek.getDate() - thisWeek.getDay());
            thisWeek.setHours(0, 0, 0, 0);

            const todayUserCount = await logoutRepo.count({
              where: { user_id: item.user_id, type: 'user', created_at: MoreThanOrEqual(today) }
            });
            const todayAdminCount = await logoutRepo.count({
              where: { user_id: item.user_id, type: 'admin', created_at: MoreThanOrEqual(today) }
            });
            const todayAutoCount = await logoutRepo.count({
              where: { user_id: item.user_id, type: 'automatic', created_at: MoreThanOrEqual(today) }
            });

            const weekUserCount = await logoutRepo.count({
              where: { user_id: item.user_id, type: 'user', created_at: MoreThanOrEqual(thisWeek) }
            });
            const weekAdminCount = await logoutRepo.count({
              where: { user_id: item.user_id, type: 'admin', created_at: MoreThanOrEqual(thisWeek) }
            });
            const weekAutoCount = await logoutRepo.count({
              where: { user_id: item.user_id, type: 'automatic', created_at: MoreThanOrEqual(thisWeek) }
            });

            const todayTotal = todayUserCount + todayAdminCount + todayAutoCount;
            const weekTotal = weekUserCount + weekAdminCount + weekAutoCount;

            item.deleted_today = todayTotal;
            item.deleted_this_week = weekTotal;
            item.deleted_by = item.type || 'user';
          } else {
            item.deleted_today = 0;
            item.deleted_this_week = 0;
            item.deleted_by = item.type || 'user';
          }

          // Real Device Info Mapping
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

          item.device_info = item.device_info || {
            device_type: devType,
            device_name: item.os ? `${devName} (${item.os})` : devName,
            device_platform: item.os || 'Windows / macOS',
            device_browser: item.browser || 'Chrome / Safari',
          };
        }
      }

      // Special mapping for subscriptions
      if (resource === 'subscriptions' || resource === 'unsubscriptions') {
        const userRepo = this.dataSource.getRepository('User');
        const courseRepo = this.dataSource.getRepository('Course');
        const invoiceRepo = this.dataSource.getRepository('Invoice');

        for (const item of data as any[]) {
          const u = item.user_id ? await userRepo.findOne({ where: { id: item.user_id } }) : null;
          const course = item.course_id ? await courseRepo.findOne({ where: { id: item.course_id } }) : null;
          const invoice = await invoiceRepo.findOne({ where: { user_id: item.user_id, course_id: item.course_id } });

          item.user = u || { id: item.user_id, full_name: 'الطالب', phone: '' };
          item.subscriptionable = course || { id: item.course_id, name: 'كورس عام' };
          item.is_manual = item.method === 'manual';
          item.invoice_id = invoice?.id || item.id;
          item.invoice_key = invoice?.id || item.id;
        }
      }

      return {
        data,
        total,
        current_page: page,
        last_page: Math.ceil(total / perPage) || 1,
        per_page: perPage,
      };
    } catch (e) {
      return { data: [], total: 0, current_page: page, last_page: 1, per_page: perPage };
    }
  }

  // Helper method for options
  private async getOptionsResponse(resource: string) {
    const entityMetadata = this.dataSource.entityMetadatas.find(
      (m) =>
        m.tableName === resource ||
        m.tableName === resource.replace(/-/g, '_') ||
        m.tableName === resource + 's',
    );

    if (!entityMetadata) {
      return [];
    }

    try {
      const repo = this.dataSource.getRepository(entityMetadata.target);
      const items = await repo.find();
      return items.map((item: any) => ({
        value: item.id,
        text: item.name || item.title || item.code || item.full_name || item.email || `ID ${item.id}`,
      }));
    } catch (e) {
      return [];
    }
  }

  // Explicit Paginate Routes
  @Get('users/paginate')
  getUsersPaginate(@Query() q: any) { return this.getPaginatedResponse('users', q); }

  @Get('courses/paginate')
  getCoursesPaginate(@Query() q: any) { return this.getPaginatedResponse('courses', q); }

  @Get('sections/paginate')
  getSectionsPaginate(@Query() q: any) { return this.getPaginatedResponse('sections', q); }

  @Get('videos/paginate')
  getVideosPaginate(@Query() q: any) { return this.getPaginatedResponse('videos', q); }

  @Get('books/paginate')
  getBooksPaginate(@Query() q: any) { return this.getPaginatedResponse('books', q); }

  @Get('exams/paginate')
  getExamsPaginate(@Query() q: any) { return this.getPaginatedResponse('exams', q); }

  @Get('partitions/paginate')
  getPartitionsPaginate(@Query() q: any) { return this.getPaginatedResponse('partitions', q); }

  @Get('questions/paginate')
  getQuestionsPaginate(@Query() q: any) { return this.getPaginatedResponse('questions', q); }

  @Get('divisions/paginate')
  getDivisionsPaginate(@Query() q: any) { return this.getPaginatedResponse('divisions', q); }

  @Get('coupons/paginate')
  getCouponsPaginate(@Query() q: any) { return this.getPaginatedResponse('coupons', q); }

  @Get('categories/paginate')
  getCategoriesPaginate(@Query() q: any) { return this.getPaginatedResponse('categories', q); }

  @Get('subscriptions/paginate')
  getSubscriptionsPaginate(@Query() q: any) { return this.getPaginatedResponse('subscriptions', q); }

  @Get('unsubscriptions/paginate')
  getUnsubscriptionsPaginate(@Query() q: any) { return this.getPaginatedResponse('subscriptions', q); }

  @Get('invoices/paginate')
  getInvoicesPaginate(@Query() q: any) { return this.getPaginatedResponse('invoices', q); }

  @Get('insert_autos/paginate')
  getInsertAutosPaginate(@Query() q: any) { return this.getPaginatedResponse('insert_autos', q); }

  @Get('login_tokens/paginate')
  getLoginTokensPaginate(@Query() q: any) { return this.getPaginatedResponse('login_tokens', q); }

  @Get('logout_tokens/paginate')
  getLogoutTokensPaginate(@Query() q: any) { return this.getPaginatedResponse('logout_tokens', q); }

  @Get('admins/paginate')
  getAdminsPaginate(@Query() q: any) { return this.getPaginatedResponse('admins', q); }

  @Get('departments/paginate')
  getDepartmentsPaginate(@Query() q: any) { return this.getPaginatedResponse('departments', q); }

  @Get('subjects/paginate')
  getSubjectsPaginate(@Query() q: any) { return this.getPaginatedResponse('subjects', q); }

  @Get('teachers/paginate')
  getTeachersPaginate(@Query() q: any) { return this.getPaginatedResponse('teachers', q); }

  @Get('community_categories/paginate')
  getCommunityCategoriesPaginate(@Query() q: any) { return this.getPaginatedResponse('community_categories', q); }

  @Get('global_notifications/paginate')
  getGlobalNotificationsPaginate(@Query() q: any) { return this.getPaginatedResponse('global_notifications', q); }

  @Get('wallet_records/paginate')
  getWalletRecordsPaginate(@Query() q: any) { return this.getPaginatedResponse('wallet_records', q); }

  @Get('exam_results/:type/paginate')
  async getAdminExamResultsByType(@Param('type') type: string, @Query() query: any) {
    const page = Math.max(1, Number(query.page) || 1);
    const perPage = Math.max(1, Number(query.per_page) || 10);
    const skip = (page - 1) * perPage;
    const targetType = (type || 'exam').toLowerCase();

    const examRepo = this.dataSource.getRepository('Exam');
    const resultRepo = this.dataSource.getRepository('ExamResult');
    const userRepo = this.dataSource.getRepository('User');

    // Find all exams matching the type
    const matchingExams = await examRepo.find({ where: { type: targetType } as any });
    const examIds = matchingExams.map((e: any) => e.id);

    if (examIds.length === 0) {
      return { data: [], total: 0, current_page: page, last_page: 1, per_page: perPage };
    }

    const whereCondition: any = { exam_id: In(examIds) };
    if (query.exam_id && Number(query.exam_id) > 0) {
      whereCondition.exam_id = Number(query.exam_id);
    }
    if (query.user_id && Number(query.user_id) > 0) {
      whereCondition.user_id = Number(query.user_id);
    }

    const [data, total] = await resultRepo.findAndCount({
      where: whereCondition,
      order: { id: 'DESC' },
      skip,
      take: perPage,
    });

    const examMap = new Map<number, any>(matchingExams.map((e: any) => [e.id, e]));
    const userIds = Array.from(new Set(data.map((r: any) => r.user_id)));
    const users: any[] = userIds.length > 0 ? await userRepo.find({ where: { id: In(userIds) } as any }) : [];
    const userMap = new Map<number, any>(users.map((u: any) => [u.id, u]));

    const mappedData = data.map((r: any) => {
      const exam = examMap.get(r.exam_id) || { name: targetType === 'hm' ? 'واجب' : 'اختبار', show_result: true };
      const user = userMap.get(r.user_id) || { id: r.user_id, full_name: 'طالب', phone: '', father_phone: '' };
      return {
        id: r.id,
        created_at: r.created_at,
        updated_at: r.created_at,
        questions_quantity: r.total,
        result: r.score,
        is_selected_count: r.answers ? r.answers.filter((a: any) => a.selected_answer).length : 0,
        user,
        exam: { ...exam, show_results: exam.show_result ?? true }
      };
    });

    return { data: mappedData, total, current_page: page, last_page: Math.ceil(total / perPage) || 1, per_page: perPage };
  }

  // Explicit Options Routes
  @Get('years/:year_id/:resource/options')
  async getYearResourceOptions(@Param('year_id') year_id: string, @Param('resource') resource: string) {
    const entityMetadata = this.dataSource.entityMetadatas.find(
      (m) =>
        m.tableName === resource ||
        m.tableName === resource.replace(/-/g, '_') ||
        m.tableName === resource + 's',
    );

    if (!entityMetadata) {
      return [];
    }

    try {
      const repo = this.dataSource.getRepository(entityMetadata.target);
      const hasYear = entityMetadata.columns.some(c => c.propertyName === 'year');

      const items = hasYear
        ? await repo.find({ where: { year: Number(year_id) } as any })
        : await repo.find();

      return items.map((item: any) => ({
        value: item.id,
        text: item.name || item.title || item.code || item.full_name || item.email || item.titleFirst || `ID ${item.id}`,
      }));
    } catch (e) {
      return [];
    }
  }

  @Get(['courses/options', 'admin/courses/options'])
  getCoursesOptions() { return this.getOptionsResponse('courses'); }

  @Get(['divisions/options', 'admin/divisions/options'])
  getDivisionsOptions() { return this.getOptionsResponse('divisions'); }

  @Get(['categories/options', 'admin/categories/options'])
  getCategoriesOptions() { return this.getOptionsResponse('categories'); }

  @Get(['departments/options', 'admin/departments/options'])
  getDepartmentsOptions() { return this.getOptionsResponse('departments'); }

  @Get(['subjects/options', 'admin/subjects/options', 'admin/withyears/subjects/options', 'admin/withyears/teachers/:teacher_id/subjects/options'])
  getSubjectsOptions() { return this.getOptionsResponse('subjects'); }

  @Get(['teachers/options', 'admin/teachers/options'])
  getTeachersOptions() { return this.getOptionsResponse('teachers'); }

  @Get(['sections/options', 'admin/sections/options', 'courses/:course_id/sections/options', 'admin/courses/:course_id/sections/options'])
  async getSectionsOptions(@Param('course_id') course_id?: string) {
    const repo = this.dataSource.getRepository('Section');
    const sections = course_id
      ? await repo.find({ where: { course_id: Number(course_id) } as any, order: { order: 'ASC' } as any })
      : await repo.find({ order: { order: 'ASC' } as any });
    return sections.map((s: any) => ({
      value: s.id,
      text: s.name || `مجموعة ${s.id}`,
    }));
  }

  @Get(['exams/options', 'admin/exams/options', 'courses/:course_id/exams/options', 'divisions/:division_id/exams/hm/options', 'divisions/:division_id/exams/exam/options', 'years/:year/exams/options'])
  async getExamsOptions(@Req() req: any) {
    const url = req.url || '';
    const repo = this.dataSource.getRepository('Exam');
    let where: any = {};
    if (url.includes('/hm/options')) {
      where.type = 'hm';
    } else if (url.includes('/exam/options')) {
      where.type = 'exam';
    }
    const exams = await repo.find({ where });
    return exams.map((e: any) => ({
      value: e.id,
      text: e.name || `امتحان ${e.id}`,
    }));
  }

  @Get(['videos/options', 'admin/videos/options', 'courses/:course_id/videos/options'])
  getVideosOptions() { return this.getOptionsResponse('videos'); }

  @Get(['partitions/options', 'admin/partitions/options'])
  getPartitionsOptions() { return this.getOptionsResponse('partitions'); }

  @Get(['questions/options', 'admin/questions/options', 'partitions/:partition_id/questions/options', 'admin/partitions/:partition_id/questions/options'])
  async getQuestionsOptions(@Param('partition_id') partition_id?: string) {
    const repo = this.dataSource.getRepository('Question');
    const questions = partition_id
      ? await repo.find({ where: { partition_id: Number(partition_id) } as any, order: { order: 'ASC' } as any })
      : await repo.find({ order: { order: 'ASC' } as any });
    return questions.map((q: any) => ({
      value: q.id,
      text: q.question || q.title || `سؤال ${q.id}`,
    }));
  }

  @Get(['coupons/options', 'admin/coupons/options'])
  getCouponsOptions() { return this.getOptionsResponse('coupons'); }

  @Get(['community_categories/options', 'admin/community_categories/options'])
  getCommunityCategoriesOptions() { return this.getOptionsResponse('community_categories'); }

  @Get(['global_notifications/options', 'admin/global_notifications/options'])
  getGlobalNotificationsOptions() { return this.getOptionsResponse('global_notifications'); }

  @Get('teachers/:teacher_id/courses/options')
  getTeacherCoursesOptions() { return this.getOptionsResponse('courses'); }

  @Get('users/get_admin_users_info')
  async getAdminUsersInfo() {
    const adminRepo = this.dataSource.getRepository('Admin');
    const userRepo = this.dataSource.getRepository('User');
    const admins = await adminRepo.find();
    const totalUsers = await userRepo.count();
    return { admins, total_users: totalUsers };
  }

  // Generic Single Resource Retrieval for Admin Editing Forms
  @Get([
    'books/:id',
    'exams/:id',
    'questions/:id',
    'sections/:id',
    'videos/:id',
    'partitions/:id',
    'coupons/:id',
    'departments/:id',
    'subjects/:id',
    'teachers/:id',
    'admins/:id',
    'community_categories/:id',
    'global_notifications/:id',
  ])
  async getSingleResourceById(@Req() req: any, @Param('id') id: string) {
    const urlParts = req.url.split('?')[0].split('/');
    // e.g. /api/books/1 -> resource is 'books'
    const resource = urlParts[urlParts.length - 2] || '';
    const numId = Number(id);

    const entityMetadata = this.dataSource.entityMetadatas.find(
      (m) =>
        m.tableName === resource ||
        m.tableName === resource.replace(/-/g, '_') ||
        m.tableName === resource + 's' ||
        m.tableName + 's' === resource,
    );

    if (!entityMetadata) {
      return { id: numId };
    }

    try {
      const repo = this.dataSource.getRepository(entityMetadata.target);
      const item = await repo.findOne({ where: { id: numId } as any });
      return item || { id: numId };
    } catch (e) {
      return { id: numId };
    }
  }

  // Safe Delete for categories and items
  @Delete('categories/:id')
  async safeDeleteCategory(@Param('id') id: string) {
    const numId = Number(id);
    if (!numId || isNaN(numId)) {
      return { message: 'المعرف غير صالح' };
    }
    try {
      const catRepo = this.dataSource.getRepository('Category');
      await catRepo.delete(numId);
      return { message: 'تم الحذف بنجاح' };
    } catch (e) {
      return { message: 'حدث خطأ أثناء الحذف' };
    }
  }
}
