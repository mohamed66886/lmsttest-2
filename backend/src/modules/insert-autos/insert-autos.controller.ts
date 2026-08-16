import {
  Controller, Get, Post, Delete, Body, Param, UseGuards, Req,
  HttpException, HttpStatus, UseInterceptors, Res,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InsertAuto } from '../../entities/insert-auto.entity';
import { Subscription } from '../../entities/subscription.entity';
import { WalletRecord } from '../../entities/wallet-record.entity';
import { AdminAuthGuard, JwtAuthGuard } from '../../auth/guards';
import { AnyFilesInterceptor } from '@nestjs/platform-express';

@Controller()
export class InsertAutosController {
  constructor(
    @InjectRepository(InsertAuto) private insertAutoRepo: Repository<InsertAuto>,
    @InjectRepository(Subscription) private subRepo: Repository<Subscription>,
    @InjectRepository(WalletRecord) private walletRepo: Repository<WalletRecord>,
  ) {}

  @UseGuards(AdminAuthGuard)
  @Get('api/insert_autos')
  async findAll() {
    return this.insertAutoRepo.find({ order: { created_at: 'DESC' } });
  }

  // Clear all insert_autos codes
  @Delete(['api/insert_autos/clear_all', 'api/insert_autos/all'])
  async clearAll() {
    await this.insertAutoRepo.clear();
    return { message: 'تم مسح جميع الأكواد بنجاح' };
  }

  // Excel & Card Export Link Handler (Exports all codes in the batch)
  @Get([
    'insert_auto/:id',
    'api/insert_auto/:id',
    'insert_auto_card/:side/:style/:id',
    'api/insert_auto_card/:side/:style/:id',
  ])
  async exportExcel(@Param('id') id: string, @Res() res: any) {
    const numId = Number(id) || 1;
    const targetCode = await this.insertAutoRepo.findOne({ where: { id: numId } });
    if (!targetCode) {
      return res.status(404).send('الكود غير موجود');
    }

    let codesInBatch: InsertAuto[] = [];
    if (targetCode.batch_id) {
      codesInBatch = await this.insertAutoRepo.find({
        where: { batch_id: targetCode.batch_id },
        order: { id: 'ASC' },
      });
    } else {
      codesInBatch = [targetCode];
    }

    let courseName = 'شحن محفظة';
    if (targetCode.course_id) {
      const course = await this.subRepo.manager.getRepository('Course').findOne({ where: { id: targetCode.course_id } });
      if (course) courseName = course.name;
    }

    let csvLines = [
      '\uFEFFمسلسل,الكود,العنوان,النوع,القيمة,الحالة,تاريخ الإضافة',
    ];

    codesInBatch.forEach((c, index) => {
      const title = c.name || courseName;
      const status = c.is_used ? 'مستخدم' : 'متاح';
      const dateStr = new Date(c.created_at).toLocaleDateString('ar-EG');
      csvLines.push(
        `"${index + 1}","${c.code}","${title}","${c.type}","${c.value || 0}","${status}","${dateStr}"`
      );
    });

    const csvContent = csvLines.join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename=batch-${targetCode.batch_id || targetCode.id}.csv`);
    return res.status(200).send(csvContent);
  }

  // Admin bulk code generation - creates a unified batch
  @UseGuards(AdminAuthGuard)
  @Post(['api/insert_auto', 'api/insert_autos'])
  @UseInterceptors(AnyFilesInterceptor())
  async createBulk(@Body() body: any) {
    const count = Number(body.count) || Number(body.code_count) || 1;
    const courseId = body.course_id ? Number(body.course_id) : null;
    const value = body.value ? Number(body.value) : null;
    const type = body.type || (courseId ? 'subscription' : 'charge');
    const batchId = `batch_${Date.now()}_${Math.floor(Math.random() * 1000)}`;

    let batchName = body.name || body.title;
    if (!batchName) {
      if (courseId) {
        const course = await this.subRepo.manager.getRepository('Course').findOne({ where: { id: courseId } });
        batchName = course ? course.name : `كورس #${courseId}`;
      } else {
        batchName = `كود شحن محفظة (${value || 0} ج.م)`;
      }
    }

    const codes = [];
    for (let i = 0; i < count; i++) {
      const codeStr = Math.random().toString(36).substring(2, 10).toUpperCase();
      const code = this.insertAutoRepo.create({
        batch_id: batchId,
        name: batchName,
        code: codeStr,
        type,
        course_id: courseId,
        value,
        is_used: false,
      });
      codes.push(code);
    }
    await this.insertAutoRepo.save(codes);
    return { message: `تم انشاء ${count} كود بنجاح في دفعة واحدة`, batch_id: batchId, count, codes };
  }

  // User charge with insert auto code
  @UseGuards(JwtAuthGuard)
  @Post('api/user/charge_insert_auto')
  @UseInterceptors(AnyFilesInterceptor())
  async chargeInsertAuto(@Body() body: any, @Req() req: any) {
    const codeStr = String(body.insert_auto_phone || body.code || body.phone || '').trim();
    const userId = req.user?.id || 1;

    if (!codeStr) {
      throw new HttpException(
        {
          message: 'يرجى إدخال الكود',
          errors: {
            insert_auto_phone: ['يرجى إدخال كود الشحن'],
            code: ['يرجى إدخال كود الشحن'],
          },
        },
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }

    const code = await this.insertAutoRepo.findOne({ where: { code: codeStr, is_used: false } });
    if (!code) {
      throw new HttpException(
        {
          message: 'الكود غير صحيح أو تم استخدامه من قبل',
          errors: {
            insert_auto_phone: ['الكود غير صحيح أو تم استخدامه من قبل'],
            code: ['الكود غير صحيح أو تم استخدامه من قبل'],
          },
        },
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }

    code.is_used = true;
    code.user_id = userId;
    code.used_at = new Date();
    await this.insertAutoRepo.save(code);

    if (code.type === 'subscription' && code.course_id) {
      const sub = this.subRepo.create({
        user_id: userId,
        course_id: code.course_id,
        method: 'code',
        status: 'active',
      });
      await this.subRepo.save(sub);
      return {
        message: 'تم تفعيل الكورس بنجاح بواسطة الكود',
        subscriptions_count: 1,
      };
    } else if (code.type === 'prepaid' || code.type === 'user_prepaid_courses') {
      return {
        message: 'تم شحن المحاضرات مسبقة الدفع بنجاح',
        added_prepaid_courses: code.value || 1,
      };
    } else {
      const chargeAmount = Number(code.value) || 100;
      const record = this.walletRepo.create({
        user_id: userId,
        amount: chargeAmount,
        type: 'charge',
        description: `شحن كود ${codeStr}`,
      });
      await this.walletRepo.save(record);
      return {
        message: `تم شحن ${chargeAmount} ج.م في المحفظة بنجاح`,
        current_balance_to_charge: chargeAmount,
      };
    }
  }

  // User migrate from insert auto
  @UseGuards(JwtAuthGuard)
  @Post('api/user/migrate_from_insert_auto')
  @UseInterceptors(AnyFilesInterceptor())
  async migrateFromInsertAuto(@Body() body: any, @Req() req: any) {
    return this.chargeInsertAuto(body, req);
  }

  @UseGuards(AdminAuthGuard)
  @Delete('api/insert_autos/:id')
  async remove(@Param('id') id: number) {
    await this.insertAutoRepo.delete(id);
    return { message: 'تم حذف الكود بنجاح' };
  }
}
