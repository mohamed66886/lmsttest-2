import { Module } from '@nestjs/common';
import { AdminCrudController } from './admin-crud.controller';

@Module({
  controllers: [AdminCrudController],
})
export class AdminModule {}
