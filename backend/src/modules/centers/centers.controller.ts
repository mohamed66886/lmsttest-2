import { Controller, Get } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Center } from '../../entities/center.entity';

@Controller('api/centers')
export class CentersController {
  constructor(
    @InjectRepository(Center) private centerRepo: Repository<Center>,
  ) {}

  @Get('options')
  async getOptions() {
    const centers = await this.centerRepo.find();
    return centers.map((c) => ({ value: c.id, text: c.name }));
  }

  @Get()
  async findAll() {
    return this.centerRepo.find();
  }
}
