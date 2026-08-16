import { AnyFilesInterceptor } from '@nestjs/platform-express';
import { Controller, Get, Post, Delete, Body, Param, UseGuards, Req, UseInterceptors } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  CommunityCategory,
  CommunityPost,
  CommunityComment,
  CommunityLike,
} from '../../entities/community.entity';
import { AdminAuthGuard, JwtAuthGuard } from '../../auth/guards';

@Controller('api')
export class CommunityController {
  constructor(
    @InjectRepository(CommunityCategory) private categoryRepo: Repository<CommunityCategory>,
    @InjectRepository(CommunityPost) private postRepo: Repository<CommunityPost>,
    @InjectRepository(CommunityComment) private commentRepo: Repository<CommunityComment>,
    @InjectRepository(CommunityLike) private likeRepo: Repository<CommunityLike>,
  ) {}

  @Get('community_categories')
  async findAllCategories() {
    return this.categoryRepo.find({ where: { is_published: true }, order: { order: 'ASC' } });
  }

  @Get('community_categories/:id')
  async findCategory(@Param('id') id: number) {
    const category = await this.categoryRepo.findOne({ where: { id } });
    const posts = await this.postRepo.find({
      where: { community_category_id: id, is_published: true },
      order: { created_at: 'DESC' },
    });
    return { ...category, posts };
  }

  @UseGuards(JwtAuthGuard)
  @Post('community_posts')
  @UseInterceptors(AnyFilesInterceptor())
  async createPost(@Body() body: any, @Req() req: any) {
    const post = this.postRepo.create({
      ...body,
      user_id: req.user?.id || 1,
    });
    await this.postRepo.save(post);
    return { message: 'تم نشر المنشور بنجاح', post };
  }

  @UseGuards(JwtAuthGuard)
  @Delete('community_posts/:id')
  async removePost(@Param('id') id: number) {
    await this.postRepo.delete(id);
    return { message: 'تم حذف المنشور بنجاح' };
  }

  @UseGuards(JwtAuthGuard)
  @Post('community_comments')
  @UseInterceptors(AnyFilesInterceptor())
  async createComment(@Body() body: any, @Req() req: any) {
    const comment = this.commentRepo.create({
      ...body,
      user_id: req.user?.id || 1,
    });
    await this.commentRepo.save(comment);
    await this.postRepo.increment({ id: body.post_id }, 'comments_count', 1);
    return { message: 'تم إضافة التعليق بنجاح', comment };
  }

  @UseGuards(JwtAuthGuard)
  @Delete('community_comments/:id')
  async removeComment(@Param('id') id: number) {
    await this.commentRepo.delete(id);
    return { message: 'تم حذف التعليق بنجاح' };
  }

  // Admin CRUD for categories
  @UseGuards(AdminAuthGuard)
  @Post('community_categories')
  @UseInterceptors(AnyFilesInterceptor())
  async createCategory(@Body() body: any) {
    const cat = this.categoryRepo.create(body);
    await this.categoryRepo.save(cat);
    return { message: 'تم إضافة مجموعة المنتدى بنجاح', category: cat };
  }

  @UseGuards(AdminAuthGuard)
  @Post('community_categories/:id')
  @UseInterceptors(AnyFilesInterceptor())
  async updateCategory(@Param('id') id: number, @Body() body: any) {
    await this.categoryRepo.update(id, body);
    return { message: 'تم تعديل مجموعة المنتدى بنجاح' };
  }

  @UseGuards(AdminAuthGuard)
  @Delete('community_categories/:id')
  async removeCategory(@Param('id') id: number) {
    await this.categoryRepo.delete(id);
    return { message: 'تم حذف مجموعة المنتدى بنجاح' };
  }
}
