import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Video } from '../../entities/video.entity';
import { VideosController } from './videos.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Video])],
  controllers: [VideosController],
  exports: [TypeOrmModule],
})
export class VideosModule {}
