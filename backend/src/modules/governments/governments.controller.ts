import { Controller, Get } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Government } from '../../entities/government.entity';

@Controller('api')
export class GovernmentsController {
  constructor(
    @InjectRepository(Government) private govRepo: Repository<Government>,
  ) {}

  @Get('governments')
  async findAll() {
    const govs = await this.govRepo.find();
    return govs.map((g) => ({ value: g.id, text: g.name }));
  }
}
