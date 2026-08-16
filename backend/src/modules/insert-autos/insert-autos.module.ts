import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { InsertAuto } from '../../entities/insert-auto.entity';
import { Subscription } from '../../entities/subscription.entity';
import { WalletRecord } from '../../entities/wallet-record.entity';
import { InsertAutosController } from './insert-autos.controller';

@Module({
  imports: [TypeOrmModule.forFeature([InsertAuto, Subscription, WalletRecord])],
  controllers: [InsertAutosController],
  exports: [TypeOrmModule],
})
export class InsertAutosModule {}
