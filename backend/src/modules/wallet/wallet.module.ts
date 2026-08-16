import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { WalletRecord } from '../../entities/wallet-record.entity';
import { User } from '../../entities/user.entity';
import { Invoice } from '../../entities/invoice.entity';
import { WalletController } from './wallet.controller';

@Module({
  imports: [TypeOrmModule.forFeature([WalletRecord, User, Invoice])],
  controllers: [WalletController],
  exports: [TypeOrmModule],
})
export class WalletModule {}

