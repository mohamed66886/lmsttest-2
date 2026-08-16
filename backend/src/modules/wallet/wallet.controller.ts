import {
  Controller, Get, Post, Delete, Body, Param, UseGuards, Req,
  UseInterceptors, Query, HttpException, HttpStatus
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { WalletRecord } from '../../entities/wallet-record.entity';
import { User } from '../../entities/user.entity';
import { Invoice } from '../../entities/invoice.entity';
import { AdminAuthGuard, JwtAuthGuard } from '../../auth/guards';
import { AnyFilesInterceptor } from '@nestjs/platform-express';

@Controller('api')
export class WalletController {
  constructor(
    @InjectRepository(WalletRecord) private walletRepo: Repository<WalletRecord>,
    @InjectRepository(User) private userRepo: Repository<User>,
    @InjectRepository(Invoice) private invoiceRepo: Repository<Invoice>,
  ) {}

  @UseGuards(JwtAuthGuard)
  @Get('wallet_records/get_current_balance')
  async getCurrentBalance(@Req() req: any) {
    const userId = req.user?.id || 1;
    const records = await this.walletRepo.find({ where: { user_id: userId } });
    let balance = 0;
    for (const r of records) {
      if (r.type === 'deduct') {
        balance -= r.amount;
      } else {
        balance += r.amount;
      }
    }
    return balance;
  }

  @UseGuards(JwtAuthGuard)
  @Get(['user/wallet_records/paginate', 'users/:id/profile/wallet_records/paginate'])
  async getUserWalletRecords(@Req() req: any, @Query() query: any, @Param('id') paramId?: number) {
    const userId = paramId ? Number(paramId) : (req.user?.id || 1);
    const page = Math.max(1, Number(query.page) || 1);
    const perPage = Math.max(1, Number(query.per_page) || 10);

    // Get all records in chronological order to calculate running balances
    const allRecords = await this.walletRepo.find({
      where: { user_id: userId },
      order: { created_at: 'ASC', id: 'ASC' },
    });

    let runningBalance = 0;
    const enriched = allRecords.map((r) => {
      const isDeduct = r.type === 'deduct';
      const changeAmount = isDeduct ? -Math.abs(r.amount) : Math.abs(r.amount);
      const prev = runningBalance;
      runningBalance += changeAmount;

      return {
        id: r.id,
        user_id: r.user_id,
        amount: r.amount,
        ammount_added: changeAmount,
        previous_balance: prev,
        updated_balance: runningBalance,
        comment: r.description || (isDeduct ? 'خصم من المحفظة' : 'شحن المحفظة'),
        description: r.description,
        type: r.type,
        created_at: r.created_at,
      };
    });

    // Default order is DESC
    const sortField = query.sort || 'id';
    const sortOrder = (query.order || 'desc').toLowerCase();

    enriched.sort((a: any, b: any) => {
      let valA = a[sortField] ?? a.id;
      let valB = b[sortField] ?? b.id;
      if (sortOrder === 'asc') {
        return valA > valB ? 1 : valA < valB ? -1 : 0;
      }
      return valA < valB ? 1 : valA > valB ? -1 : 0;
    });

    const total = enriched.length;
    const skip = (page - 1) * perPage;
    const data = enriched.slice(skip, skip + perPage);

    return {
      data,
      total,
      current_page: page,
      last_page: Math.ceil(total / perPage) || 1,
      per_page: perPage,
    };
  }

  @UseGuards(JwtAuthGuard)
  @Get(['user/wallet_invoices/paginate', 'users/:id/profile/wallet_invoices/paginate'])
  async getUserWalletInvoices(@Req() req: any, @Query() query: any, @Param('id') paramId?: number) {
    const userId = paramId ? Number(paramId) : (req.user?.id || 1);
    const page = Math.max(1, Number(query.page) || 1);
    const perPage = Math.max(1, Number(query.per_page) || 10);
    const skip = (page - 1) * perPage;

    const [invoices, total] = await this.invoiceRepo.findAndCount({
      where: { user_id: userId },
      order: { id: 'DESC' },
      skip,
      take: perPage,
    });

    const data = invoices.map((inv) => ({
      id: inv.id,
      total_price: inv.amount,
      price: inv.amount,
      invoice_provider: inv.method || 'fawry_ref',
      invoice_status: inv.status || 'paid',
      reference_number: inv.notes && inv.notes.includes('REF') ? inv.notes : `REF-${inv.id}`,
      payment_time: inv.status === 'paid' ? inv.created_at : null,
      payment_method: inv.method || 'فوري',
      invoice_id: inv.id,
      created_at: inv.created_at,
    }));

    return {
      data,
      total,
      current_page: page,
      last_page: Math.ceil(total / perPage) || 1,
      per_page: perPage,
    };
  }

  @UseGuards(JwtAuthGuard)
  @Post('wallet_records/charge_balance')
  @UseInterceptors(AnyFilesInterceptor())
  async chargeBalance(@Req() req: any, @Body() body: any) {
    const userId = req.user?.id || 1;
    const amount = Number(body.ammount || body.amount) || 0;
    if (amount <= 0) {
      throw new HttpException(
        { errors: { ammount: ['يجب إدخال مبلغ صالح أكبر من صفر'] } },
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }

    const refNumber = `REF${Math.floor(10000000 + Math.random() * 90000000)}`;

    const invoice = this.invoiceRepo.create({
      user_id: userId,
      amount,
      status: 'pending',
      notes: `كود مرجعي: ${refNumber}`,
      method: 'fawry_ref',
    });
    await this.invoiceRepo.save(invoice);

    return {
      message: 'تم انشاء الفاتورة بنجاح',
      referenceNumber: refNumber,
      invoice_id: invoice.id,
      url: `/me/wallet`,
    };
  }

  // Admin Manual Wallet Charging
  @UseGuards(AdminAuthGuard)
  @Post(['wallet/manual/manual_charge', 'wallet_records/manual_charge'])
  @UseInterceptors(AnyFilesInterceptor())
  async manualCharge(@Body() body: any) {
    const rawPhones = String(body.phone || '').trim();
    // frontend sends ammount_to_add
    const amount = Number(body.amount || body.ammount_to_add) || 0;
    const description = body.description || 'شحن يدوي للمحفظة من الأدمن';

    // split by space, comma, or newline
    const phones = rawPhones.split(/[\s,]+/).filter(p => p.trim() !== '');
    
    const usersMap = {};
    const notFoundUsers = [];

    for (let phone of phones) {
      phone = phone.trim();
      const phoneWithoutZero = phone.replace(/^0+/, '');
      const phoneWithZero = '0' + phoneWithoutZero;

      // search for user with or without leading zero
      const user = await this.userRepo.createQueryBuilder('user')
        .where('user.phone = :p1 OR user.phone = :p2', { p1: phoneWithZero, p2: phoneWithoutZero })
        .getOne();

      if (!user) {
        notFoundUsers.push(phone);
        continue;
      }

      // create wallet record
      const record = this.walletRepo.create({
        user_id: user.id,
        amount,
        type: 'charge',
        description,
      });
      await this.walletRepo.save(record);

      usersMap[user.id] = amount;
    }

    const allFound = notFoundUsers.length === 0;
    return {
      message: allFound 
        ? 'تم شحن المحفظة لجميع الأرقام بنجاح' 
        : 'تم تنفيذ العملية مع ملاحظة وجود أرقام غير مسجلة',
      result: {
        users: usersMap,
        not_found_users: notFoundUsers,
      },
    };
  }

  @UseGuards(AdminAuthGuard)
  @Get('wallet_records')
  async findAll() {
    return this.walletRepo.find({ order: { created_at: 'DESC' } });
  }

  @UseGuards(AdminAuthGuard)
  @Post('wallet_records')
  @UseInterceptors(AnyFilesInterceptor())
  async create(@Body() body: any) {
    const record = this.walletRepo.create({
      user_id: body.user_id,
      amount: Number(body.amount),
      type: body.type || 'manual_charge',
      description: body.description || 'شحن يدوي من الأدمن',
    });
    await this.walletRepo.save(record);
    return { message: 'تم تعديل رصيد المحفظة بنجاح', record };
  }
}

