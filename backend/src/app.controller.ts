import { Controller, Get, Req, Res } from '@nestjs/common';
import { Request, Response } from 'express';
import { join } from 'path';
import { existsSync } from 'fs';

@Controller()
export class AppController {
  @Get('sanctum/csrf-cookie')
  sanctumCsrfCookie(@Res() res: Response) {
    res.cookie('XSRF-TOKEN', 'nestjs-csrf-token', {
      httpOnly: false,
      sameSite: 'lax',
    });
    return res.status(204).send();
  }

  @Get('*')
  serveApp(@Req() req: Request, @Res() res: Response) {
    const url = req.url.split('?')[0];

    // Handle Sanctum CSRF cookie
    if (url === '/sanctum/csrf-cookie') {
      res.cookie('XSRF-TOKEN', 'nestjs-csrf-token', {
        httpOnly: false,
        sameSite: 'lax',
      });
      return res.status(204).send();
    }

    // Don't intercept unmatched API calls - return 404 JSON
    if (url.startsWith('/api')) {
      return res.status(404).json({ statusCode: 404, message: `Cannot GET ${url}` });
    }

    const frontendDir = join(process.cwd(), '..', 'frontend');
    const requestedFilePath = join(frontendDir, url);

    // If exact physical file exists in frontend directory (CSS, JS, manifest, images), serve it!
    if (existsSync(requestedFilePath) && !requestedFilePath.endsWith('/')) {
      return res.sendFile(requestedFilePath);
    }

    // For all SPA client routes (e.g. /register, /login, /adel-ahmed-admin-panel/login), serve index.html
    return res.sendFile(join(frontendDir, 'index.html'));
  }
}
