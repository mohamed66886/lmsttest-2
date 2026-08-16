import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtStrategy, AdminJwtStrategy, TeacherJwtStrategy } from './jwt.strategy';
import { User } from '../entities/user.entity';
import { Admin } from '../entities/admin.entity';
import { Teacher } from '../entities/teacher.entity';
import { LoginToken, LogoutToken } from '../entities/login-token.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([User, Admin, Teacher, LoginToken, LogoutToken]),
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get('JWT_SECRET'),
        signOptions: { expiresIn: configService.get('JWT_EXPIRES_IN') },
      }),
      inject: [ConfigService],
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy, AdminJwtStrategy, TeacherJwtStrategy],
  exports: [AuthService, JwtModule],
})
export class AuthModule {}
