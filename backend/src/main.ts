import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as cookieParser from 'cookie-parser';
import { Request, Response, NextFunction } from 'express';
import { join } from 'path';
import { existsSync, mkdirSync } from 'fs';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Ensure necessary upload directories exist
  const uploadDirs = [
    'uploads',
    'uploads/questions',
    'uploads/videos',
    'uploads/books',
    'uploads/courses',
    'uploads/teachers',
    'uploads/birth_certificates',
    'uploads/invoices',
    'uploads/centers',
  ];
  for (const dir of uploadDirs) {
    const fullDir = join(process.cwd(), dir);
    if (!existsSync(fullDir)) {
      mkdirSync(fullDir, { recursive: true });
    }
  }

  // Enable CORS
  const configuredOrigin = process.env.CORS_ORIGIN;
  let corsOrigin: any;

  if (configuredOrigin && configuredOrigin !== '*' && configuredOrigin.trim() !== '') {
    corsOrigin = configuredOrigin.split(',').map((o) => o.trim());
  } else {
    // Dynamic origin handler allowing all origins while supporting credentials
    corsOrigin = (requestOrigin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
      callback(null, true);
    };
  }

  app.enableCors({
    origin: corsOrigin,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS', 'HEAD'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'X-Requested-With',
      'Accept',
      'Origin',
      'Access-Control-Request-Method',
      'Access-Control-Request-Headers',
    ],
  });

  // Explicit CORS headers middleware for all requests and preflights
  app.use((req: Request, res: Response, next: NextFunction) => {
    const origin = req.headers.origin || '*';
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS, HEAD');
    res.setHeader(
      'Access-Control-Allow-Headers',
      'Content-Type, Authorization, X-Requested-With, Accept, Origin, Access-Control-Request-Method, Access-Control-Request-Headers',
    );

    if (req.method === 'OPTIONS') {
      return res.status(200).end();
    }
    next();
  });

  // Cookie parser
  app.use(cookieParser());

  // Global validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: false,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  // SPA Fallback & Static Files Middleware
  app.use((req: Request, res: Response, next: NextFunction) => {
    const url = req.url.split('?')[0];

    // Serve uploaded files and video assets
    if (url.startsWith('/uploads/') || url.startsWith('/videos/')) {
      let uploadFilePath = join(process.cwd(), url);
      if (!existsSync(uploadFilePath) && url.startsWith('/videos/')) {
        uploadFilePath = join(process.cwd(), 'uploads', url);
      }
      if (existsSync(uploadFilePath)) {
        return res.sendFile(uploadFilePath);
      }
    }

    // Pass API, Sanctum, and InsertAuto export links directly to NestJS controllers
    if (
      url.startsWith('/api') ||
      url.startsWith('/sanctum') ||
      url.startsWith('/insert_auto') ||
      url.startsWith('/insert_auto_card')
    ) {
      return next();
    }

    const possibleFrontendPaths = [
      join(process.cwd(), '..', 'frontend', 'build'),
      join(process.cwd(), 'build'),
      join(process.cwd(), 'public'),
      join(process.cwd(), '..', 'frontend'),
    ];

    const frontendDir =
      possibleFrontendPaths.find((p) => existsSync(join(p, 'index.html'))) ||
      join(process.cwd(), '..', 'frontend');
    const requestedFilePath = join(frontendDir, url);

    // If exact physical file exists in frontend (CSS, JS, images, manifest), serve it!
    if (existsSync(requestedFilePath) && !requestedFilePath.endsWith('/')) {
      return res.sendFile(requestedFilePath);
    }

    // For all SPA routes, serve index.html if available
    const indexPath = join(frontendDir, 'index.html');
    if (existsSync(indexPath)) {
      return res.sendFile(indexPath);
    }

    return next();
  });

  const configService = app.get(ConfigService);
  const port = configService.get('PORT') || 8080;
  await app.listen(port);
  console.log(`🚀 Server running on http://localhost:${port}`);
}
bootstrap();
