import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { PrismaService } from './prisma/prisma.service';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { json, type NextFunction, type Request, type Response } from 'express';
import type { NestExpressApplication } from '@nestjs/platform-express';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.setGlobalPrefix('api');

  // Behind CloudFront / API Gateway the client IP arrives in X-Forwarded-For. Set TRUST_PROXY to
  // the number of proxy hops in front of the app (e.g. 2) so rate limiting sees real client IPs.
  // Left unset locally, where there is no proxy.
  if (process.env.TRUST_PROXY) {
    const hops = Number(process.env.TRUST_PROXY);
    app.set('trust proxy', Number.isFinite(hops) ? hops : process.env.TRUST_PROXY);
  }

  // Security headers (HSTS, nosniff, frame-deny, no X-Powered-By ...). The API serves JSON only.
  // same-site lets the frontend on another port (dev) or the same domain (prod) read responses.
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'same-site' } }));
  app.use(cookieParser());
  // Only document uploads may be larger than the normal 100 KB request limit.
  // Wrapped in a function: Nest leaves out its own parser when it finds one called "jsonParser".
  const parseUpload = json({ limit: '5mb' });
  app.use('/api/profile/me/documents', (req: Request, res: Response, next: NextFunction) => parseUpload(req, res, next));
  const allowedOrigins = new Set<string>();
  if (process.env.NODE_ENV !== 'production') {
    for (const port of [3000, 3001, 3002, 3003, 3004]) {
      allowedOrigins.add(`http://localhost:${port}`);
    }
  }
  // FRONTEND_URL and CORS_ORIGINS (comma-separated) list extra trusted origins.
  for (const origin of [process.env.FRONTEND_URL, ...(process.env.CORS_ORIGINS || '').split(',')]) {
    const trimmed = origin?.trim().replace(/\/$/, '');
    if (trimmed) allowedOrigins.add(trimmed);
  }

  app.enableCors({
    origin: (origin, callback) => {
      // Untrusted origins get no CORS headers, so browsers block cross-origin reads.
      // Same-origin requests (production serves the app and /api from one CloudFront domain)
      // do not need CORS headers and keep working.
      callback(null, !origin || allowedOrigins.has(origin));
    },
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    credentials: true,
  });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));

  // Database connection verification test on startup
  const prisma = app.get(PrismaService);
  try {
    await prisma.$connect();
    console.log('✅ Database connection test successful!');
  } catch (err: any) {
    console.error('❌ Database connection test failed on startup:', err.message || err);
  }

  await app.listen(process.env.PORT ?? 4000);
}

bootstrap();
