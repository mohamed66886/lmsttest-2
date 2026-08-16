import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  CommunityCategory,
  CommunityPost,
  CommunityComment,
  CommunityLike,
} from '../../entities/community.entity';
import { CommunityController } from './community.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      CommunityCategory,
      CommunityPost,
      CommunityComment,
      CommunityLike,
    ]),
  ],
  controllers: [CommunityController],
  exports: [TypeOrmModule],
})
export class CommunityModule {}
