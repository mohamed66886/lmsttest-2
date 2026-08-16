import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Government } from '../../entities/government.entity';
import { GovernmentsController } from './governments.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Government])],
  controllers: [GovernmentsController],
})
export class GovernmentsModule {}
