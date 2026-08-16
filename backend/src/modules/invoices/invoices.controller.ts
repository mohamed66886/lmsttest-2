import { Controller, Get, Post, Delete, Body, Param, UseGuards, UseInterceptors, UploadedFile, Req } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Invoice } from '../../entities/invoice.entity';
import { Subscription } from '../../entities/subscription.entity';
import { Course } from '../../entities/course.entity';
import { AdminAuthGuard, JwtAuthGuard } from '../../auth/guards';
import { FileInterceptor, AnyFilesInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';

@Controller('api/invoices')
export class InvoicesController {
  constructor(
    @InjectRepository(Invoice) private invoiceRepo: Repository<Invoice>,
    @InjectRepository(Subscription) private subRepo: Repository<Subscription>,
    @InjectRepository(Course) private courseRepo: Repository<Course>,
  ) {}

  @UseGuards(AdminAuthGuard)
  @Get()
  async findAll() {
    return this.invoiceRepo.find({ order: { created_at: 'DESC' } });
  }

  @UseGuards(AdminAuthGuard)
  @Post()
  @UseInterceptors(AnyFilesInterceptor())
  @UseInterceptors(
    FileInterceptor('picture', {
      storage: diskStorage({
        destination: './uploads/invoices',
        filename: (req, file, cb) => {
          const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
          cb(null, `invoice-${uniqueSuffix}${extname(file.originalname)}`);
        },
      }),
    }),
  )
  async create(@Body() body: any, @UploadedFile() file: any) {
    const data = { ...body };
    if (file) data.picture = `uploads/invoices/${file.filename}`;
    const invoice = this.invoiceRepo.create(data as Partial<Invoice>);
    await this.invoiceRepo.save(invoice);

    if (invoice.status === 'paid' && invoice.course_id && invoice.user_id) {
      const existingSub = await this.subRepo.findOne({
        where: { user_id: invoice.user_id, course_id: invoice.course_id, status: 'active' },
      });
      if (!existingSub) {
        const sub = this.subRepo.create({
          user_id: invoice.user_id,
          course_id: invoice.course_id,
          status: 'active',
          method: invoice.method || 'fawry',
        });
        await this.subRepo.save(sub);
        await this.courseRepo.increment({ id: invoice.course_id }, 'subscription_count', 1);
      }
    }

    return { message: 'تم اضافة الفاتورة بنجاح', invoice };
  }

  @UseGuards(AdminAuthGuard)
  @Post(':id')
  @UseInterceptors(AnyFilesInterceptor())
  async update(@Param('id') id: number, @Body() body: any) {
    await this.invoiceRepo.update(id, body);
    const invoice = await this.invoiceRepo.findOne({ where: { id } });
    if (invoice && invoice.status === 'paid' && invoice.course_id && invoice.user_id) {
      const existingSub = await this.subRepo.findOne({
        where: { user_id: invoice.user_id, course_id: invoice.course_id, status: 'active' },
      });
      if (!existingSub) {
        const sub = this.subRepo.create({
          user_id: invoice.user_id,
          course_id: invoice.course_id,
          status: 'active',
          method: invoice.method || 'fawry',
        });
        await this.subRepo.save(sub);
        await this.courseRepo.increment({ id: invoice.course_id }, 'subscription_count', 1);
      }
    }
    return { message: 'تم تعديل الفاتورة بنجاح' };
  }

  @UseGuards(AdminAuthGuard)
  @Delete(':id')
  async remove(@Param('id') id: number) {
    await this.invoiceRepo.delete(id);
    return { message: 'تم حذف الفاتورة بنجاح' };
  }

  // ===================== FAWATERAK WEBHOOKS =====================
  @Post(['/api/webhooks/fawaterak_json', '/api/webhooks/fawaterak/paid', '/wc-api/fawaterak_webhook_json'])
  @UseInterceptors(AnyFilesInterceptor())
  async handleFawaterakPaidWebhook(@Body() body: any) {
    const invoiceId =
      body.invoice_id ||
      body.invoiceId ||
      body.id ||
      body.payment_data?.fawryCode ||
      body.referenceNumber ||
      body.reference_number;
    const invoiceKey = body.invoice_key || body.intent_key || body.invoiceKey;

    let invoice: Invoice | null = null;

    if (invoiceKey) {
      invoice = await this.invoiceRepo.findOne({ where: { invoice_key: invoiceKey } });
    }

    if (!invoice && invoiceId) {
      invoice = await this.invoiceRepo.findOne({ where: { invoice_id: Number(invoiceId) } });
    }

    if (!invoice && invoiceId) {
      invoice = await this.invoiceRepo.findOne({ where: { reference_number: String(invoiceId) } });
    }

    if (!invoice && invoiceId && !isNaN(Number(invoiceId))) {
      invoice = await this.invoiceRepo.findOne({ where: { id: Number(invoiceId) } });
    }

    if (invoice) {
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
            method: invoice.method || 'fawaterk',
          });
          await this.subRepo.save(sub);
          await this.courseRepo.increment({ id: invoice.course_id }, 'subscription_count', 1);
        }
      }
    }

    return { status: 'success', message: 'Webhook processed successfully' };
  }

  @Post(['/api/webhooks/fawaterak/failed', '/api/webhooks/fawaterak/cancel'])
  @UseInterceptors(AnyFilesInterceptor())
  async handleFawaterakFailedWebhook(@Body() body: any) {
    const invoiceId = body.invoice_id || body.invoiceId || body.id;
    const invoiceKey = body.invoice_key || body.intent_key;

    let invoice: Invoice | null = null;
    if (invoiceKey) {
      invoice = await this.invoiceRepo.findOne({ where: { invoice_key: invoiceKey } });
    }
    if (!invoice && invoiceId) {
      invoice = await this.invoiceRepo.findOne({ where: { invoice_id: Number(invoiceId) } });
    }

    if (invoice) {
      invoice.status = 'rejected';
      await this.invoiceRepo.save(invoice);
    }

    return { status: 'success' };
  }
}


