import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';

// Entities
import * as Entities from './entities';

// Modules
import { AuthModule } from './auth/auth.module';
import { GovernmentsModule } from './modules/governments/governments.module';
import { CentersModule } from './modules/centers/centers.module';
import { CoursesModule } from './modules/courses/courses.module';
import { SectionsModule } from './modules/sections/sections.module';
import { VideosModule } from './modules/videos/videos.module';
import { BooksModule } from './modules/books/books.module';
import { ExamsModule } from './modules/exams/exams.module';
import { PartitionsModule } from './modules/partitions/partitions.module';
import { QuestionsModule } from './modules/questions/questions.module';
import { UsersModule } from './modules/users/users.module';
import { SubscriptionsModule } from './modules/subscriptions/subscriptions.module';
import { InvoicesModule } from './modules/invoices/invoices.module';
import { InsertAutosModule } from './modules/insert-autos/insert-autos.module';
import { WalletModule } from './modules/wallet/wallet.module';
import { CouponsModule } from './modules/coupons/coupons.module';
import { DivisionsModule } from './modules/divisions/divisions.module';
import { DepartmentsModule } from './modules/departments/departments.module';
import { TeachersModule } from './modules/teachers/teachers.module';
import { CommunityModule } from './modules/community/community.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { AnalyticsModule } from './modules/analytics/analytics.module';
import { AdminModule } from './modules/admin/admin.module';
import { AdminsModule } from './modules/admins/admins.module';
import { PaymentInfoModule } from './modules/payment-info/payment-info.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),

    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'sqljs',
        autoSave: true,
        location: configService.get('DB_DATABASE', './database.sqlite'),
        entities: Object.values(Entities),
        synchronize: true, // auto create database tables
        logging: false,
      }),
    }),

    ServeStaticModule.forRoot({
      rootPath: join(process.cwd(), 'uploads'),
      serveRoot: '/uploads',
    }),
    ServeStaticModule.forRoot({
      rootPath: join(process.cwd(), '..', 'frontend'),
      serveRoot: '/',
      exclude: ['/api/(.*)', '/sanctum/(.*)'],
    }),

    AuthModule,
    AdminModule,
    GovernmentsModule,
    CentersModule,
    CoursesModule,
    SectionsModule,
    VideosModule,
    BooksModule,
    ExamsModule,
    PartitionsModule,
    QuestionsModule,
    UsersModule,
    SubscriptionsModule,
    InvoicesModule,
    InsertAutosModule,
    WalletModule,
    CouponsModule,
    DivisionsModule,
    DepartmentsModule,
    TeachersModule,
    CommunityModule,
    NotificationsModule,
    AnalyticsModule,
    AdminsModule,
    PaymentInfoModule,
  ],
})
export class AppModule {}
