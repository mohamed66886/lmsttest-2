import { Injectable, UnauthorizedException, BadRequestException, HttpException, HttpStatus } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { ConfigService } from '@nestjs/config';
import { UAParser } from 'ua-parser-js';
import { User } from '../entities/user.entity';
import { Admin } from '../entities/admin.entity';
import { Teacher } from '../entities/teacher.entity';
import { LoginToken, LogoutToken } from '../entities/login-token.entity';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private userRepo: Repository<User>,
    @InjectRepository(Admin) private adminRepo: Repository<Admin>,
    @InjectRepository(Teacher) private teacherRepo: Repository<Teacher>,
    @InjectRepository(LoginToken) private loginTokenRepo: Repository<LoginToken>,
    @InjectRepository(LogoutToken) private logoutTokenRepo: Repository<LogoutToken>,
    private jwtService: JwtService,
    private configService: ConfigService,
  ) {}

  // ===================== USER AUTH =====================

  async registerUser(data: any, userAgent?: string, ip?: string) {
    const existing = await this.userRepo.findOne({ where: { phone: String(data.phone) } });
    if (existing) {
      throw new HttpException(
        { message: 'رقم الهاتف مسجل بالفعل', errors: { phone: ['رقم الهاتف مسجل بالفعل'] } },
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }

    if (String(data.phone) === String(data.father_phone)) {
      throw new HttpException(
        { message: 'رقم الأب لا يمكن أن يكون نفس رقم الطالب', errors: { father_phone: ['رقم الأب لا يمكن أن يكون نفس رقم الطالب'] } },
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }

    const arabicRegex = /^[\u0600-\u06FF\s]+$/;
    if (!arabicRegex.test(data.first_name) || !arabicRegex.test(data.second_name) || !arabicRegex.test(data.third_name) || !arabicRegex.test(data.last_name)) {
      throw new HttpException(
        { message: 'الأسماء يجب أن تكون باللغة العربية', errors: { first_name: ['الأسماء يجب أن تكون باللغة العربية'] } },
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }

    if (data.national_id) {
      const nationalIdExists = await this.userRepo.findOne({ where: { national_id: data.national_id } });
      if (nationalIdExists) {
        throw new HttpException(
          { message: 'الرقم القومي مسجل بالفعل', errors: { national_id: ['الرقم القومي مسجل بالفعل'] } },
          HttpStatus.UNPROCESSABLE_ENTITY,
        );
      }
    }

    if (data.email) {
      const emailExists = await this.userRepo.findOne({ where: { email: data.email } });
      if (emailExists) {
        throw new HttpException(
          { message: 'البريد الإلكتروني مسجل بالفعل', errors: { email: ['البريد الإلكتروني مسجل بالفعل'] } },
          HttpStatus.UNPROCESSABLE_ENTITY,
        );
      }
    }

    const hashedPassword = await bcrypt.hash(data.password, 10);
    const user = this.userRepo.create({
      first_name: data.first_name,
      second_name: data.second_name,
      third_name: data.third_name,
      last_name: data.last_name,
      full_name: `${data.first_name} ${data.second_name} ${data.third_name} ${data.last_name}`,
      phone: String(data.phone),
      father_phone: data.father_phone ? String(data.father_phone) : null,
      email: data.email || null,
      password: hashedPassword,
      government_id: data.government_id,
      year: data.year || 3,
      gender: data.gender,
      education_type: data.education_type,
      national_id: data.national_id,
      birth_certificate_url: data.birth_certificate_url || null,
    });
    const saved = await this.userRepo.save(user);

    const token = this.generateUserToken(saved);

    const parser = new UAParser(userAgent || '');
    const browser = parser.getBrowser();
    const os = parser.getOS();
    const device = parser.getDevice();

    const loginToken = this.loginTokenRepo.create({
      user_id: saved.id,
      token,
      device: device.type || 'web',
      ip: ip || '0.0.0.0',
      browser: browser.name ? `${browser.name} ${browser.version || ''}`.trim() : null,
      os: os.name ? `${os.name} ${os.version || ''}`.trim() : null,
    });
    await this.loginTokenRepo.save(loginToken);

    return {
      token,
      user: this.sanitizeUser(saved),
    };
  }

  async loginUser(data: any, userAgent?: string, ip?: string) {
    const phone = String(data.phone);
    let user: User;

    if (data.with_code) {
      // Login with code - phone is the code and password is repeated
      user = await this.userRepo.findOne({ where: { phone } });
    } else {
      user = await this.userRepo.findOne({ where: { phone } });
    }

    if (!user) {
      throw new HttpException(
        { message: 'بيانات الدخول غير صحيحة', errors: { phone: ['رقم الهاتف غير مسجل'] } },
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }

    const validPassword = await bcrypt.compare(data.password, user.password);
    if (!validPassword) {
      throw new HttpException(
        { message: 'كلمة السر غير صحيحة', errors: { password: ['كلمة السر غير صحيحة'] } },
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }

    const token = this.generateUserToken(user);

    const parser = new UAParser(userAgent || '');
    const browser = parser.getBrowser();
    const os = parser.getOS();
    const device = parser.getDevice();

    // Save login token
    const loginToken = this.loginTokenRepo.create({
      user_id: user.id,
      token,
      device: device.type || 'web',
      ip: ip || '0.0.0.0',
      browser: browser.name ? `${browser.name} ${browser.version || ''}`.trim() : null,
      os: os.name ? `${os.name} ${os.version || ''}`.trim() : null,
    });
    await this.loginTokenRepo.save(loginToken);

    return {
      token,
      user: this.sanitizeUser(user),
    };
  }

  async logoutUser(userId: number) {
    if (userId) {
      const logoutToken = this.logoutTokenRepo.create({
        user_id: userId,
      });
      await this.logoutTokenRepo.save(logoutToken);
    }
    return { message: 'تم تسجيل الخروج بنجاح' };
  }

  // ===================== ADMIN AUTH =====================

  async loginAdmin(data: any) {
    const inputEmail = String(data.email || '').trim().toLowerCase();
    let admin = await this.adminRepo.findOne({ where: { email: data.email } });
    
    if (!admin) {
      // Try lowercase matching or matching without domain if user typed just username
      const allAdmins = await this.adminRepo.find();
      admin = allAdmins.find(
        (a) =>
          a.email?.toLowerCase() === inputEmail ||
          a.email?.toLowerCase().startsWith(inputEmail + '@') ||
          (inputEmail === 'admin' && a.email?.toLowerCase().includes('admin'))
      ) || null;
    }

    // If still no admin exists in DB at all, auto create default admin
    if (!admin) {
      const count = await this.adminRepo.count();
      if (count === 0) {
        const hashedPassword = await bcrypt.hash('admin123', 10);
        admin = await this.adminRepo.save(
          this.adminRepo.create({
            name: 'الأدمن الرئيسي',
            email: 'admin@mohamed-rashad.com',
            password: hashedPassword,
          })
        );
      }
    }

    if (!admin) {
      throw new HttpException(
        { message: 'بيانات غير صحيحة', errors: { email: ['اسم المستخدم غير صحيح'] } },
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }

    const valid = await bcrypt.compare(data.password, admin.password);
    if (!valid) {
      throw new HttpException(
        { message: 'كلمة السر غير صحيحة', errors: { password: ['كلمة السر غير صحيحة'] } },
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }

    const token = this.jwtService.sign(
      { sub: admin.id, email: admin.email, role: 'admin' },
      {
        secret: this.configService.get('ADMIN_JWT_SECRET'),
        expiresIn: this.configService.get('ADMIN_JWT_EXPIRES_IN'),
      },
    );

    return {
      token,
      user: { id: admin.id, email: admin.email, name: admin.name, allowed_pages: admin.allowed_pages },
    };
  }

  async logoutAdmin() {
    return { message: 'تم تسجيل الخروج بنجاح' };
  }

  // ===================== TEACHER AUTH =====================

  async loginTeacher(data: any) {
    const teacher = await this.teacherRepo.findOne({ where: { email: data.email } });
    if (!teacher) {
      throw new HttpException(
        { message: 'بيانات غير صحيحة', errors: { email: ['اسم المستخدم غير صحيح'] } },
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }

    const valid = await bcrypt.compare(data.password, teacher.password);
    if (!valid) {
      throw new HttpException(
        { message: 'كلمة السر غير صحيحة', errors: { password: ['كلمة السر غير صحيحة'] } },
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }

    const token = this.jwtService.sign(
      { sub: teacher.id, email: teacher.email, role: 'teacher' },
      {
        secret: this.configService.get('TEACHER_JWT_SECRET'),
        expiresIn: this.configService.get('TEACHER_JWT_EXPIRES_IN'),
      },
    );

    return {
      token,
      user: { id: teacher.id, email: teacher.email, name: teacher.name },
    };
  }

  async logoutTeacher() {
    return { message: 'تم تسجيل الخروج بنجاح' };
  }

  // ===================== HELPERS =====================

  private generateUserToken(user: User): string {
    return this.jwtService.sign(
      { sub: user.id, phone: user.phone, role: 'user' },
      {
        secret: this.configService.get('JWT_SECRET'),
        expiresIn: this.configService.get('JWT_EXPIRES_IN'),
      },
    );
  }

  private sanitizeUser(user: User) {
    const { password, ...result } = user;
    return result;
  }
}
