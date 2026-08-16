import { Controller, Post, Get, Body, Query, Res, UseInterceptors } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Invoice } from '../../entities/invoice.entity';
import { Subscription } from '../../entities/subscription.entity';
import { Course } from '../../entities/course.entity';
import { AnyFilesInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';

@Controller()
export class WebhooksController {
  constructor(
    @InjectRepository(Invoice) private invoiceRepo: Repository<Invoice>,
    @InjectRepository(Subscription) private subRepo: Repository<Subscription>,
    @InjectRepository(Course) private courseRepo: Repository<Course>,
  ) {}

  // ===================== FAWATERAK WEBHOOKS =====================
  @Post([
    'webhooks/payment/paid',
    'api/webhooks/fawaterak_json',
    'api/webhooks/fawaterak/paid',
    'wc-api/fawaterak_webhook_json',
  ])
  @UseInterceptors(AnyFilesInterceptor())
  async handlePaidWebhook(@Body() body: any) {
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

  @Post(['webhooks/payment/failed', 'api/webhooks/fawaterak/failed', 'api/webhooks/fawaterak/cancel'])
  @UseInterceptors(AnyFilesInterceptor())
  async handleFailedWebhook(@Body() body: any) {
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

  // Redirection Endpoints for user browser
  @Get(['payment/success', 'api/payment/success'])
  handlePaymentSuccess(@Query() query: any, @Res() res: Response) {
    return res.redirect('/me/invoices');
  }

  @Get(['payment/failed', 'api/payment/failed'])
  handlePaymentFailed(@Query() query: any, @Res() res: Response) {
    return res.redirect('/me/invoices');
  }

  @Get(['payment/pending', 'api/payment/pending'])
  handlePaymentPending(@Query() query: any, @Res() res: Response) {
    return res.redirect('/me/invoices');
  }
}
