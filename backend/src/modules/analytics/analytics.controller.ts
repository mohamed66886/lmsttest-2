import { AnyFilesInterceptor } from '@nestjs/platform-express';
import { Controller, Post, Body, Param, Req, UseInterceptors } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Visitor, VisitorVisit } from '../../entities/notification.entity';

@Controller('api/ana')
export class AnalyticsController {
  constructor(
    @InjectRepository(Visitor) private visitorRepo: Repository<Visitor>,
    @InjectRepository(VisitorVisit) private visitRepo: Repository<VisitorVisit>,
  ) {}

  @Post('init')
  @UseInterceptors(AnyFilesInterceptor())
  async initVisitor(@Body() body: any, @Req() req: any) {
    const visitor = this.visitorRepo.create({
      uid: body.uid,
      referrer: body.referrer,
      fbclid: body.fbclid,
      user_id: req.user?.id || null,
    });
    const savedVisitor = await this.visitorRepo.save(visitor);

    const visit = this.visitRepo.create({
      visitor_id: savedVisitor.id,
      full_url: body.full_url,
      is_admin: Boolean(body.is_admin),
    });
    const savedVisit = await this.visitRepo.save(visit);

    return {
      visitor_id: savedVisitor.id,
      visitor_visit_id: savedVisit.id,
    };
  }

  @Post('init/:visitorId')
  @UseInterceptors(AnyFilesInterceptor())
  async initVisit(@Param('visitorId') visitorId: number, @Body() body: any) {
    const visit = this.visitRepo.create({
      visitor_id: Number(visitorId),
      full_url: body.full_url,
      is_admin: Boolean(body.is_admin),
    });
    const savedVisit = await this.visitRepo.save(visit);

    return {
      visitor_visit_id: savedVisit.id,
    };
  }
}
