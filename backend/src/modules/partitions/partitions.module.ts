import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Partition } from '../../entities/partition.entity';
import { PartitionsController } from './partitions.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Partition])],
  controllers: [PartitionsController],
  exports: [TypeOrmModule],
})
export class PartitionsModule {}
