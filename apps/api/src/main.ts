import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { VersioningType } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { NextFunction, Request, Response } from 'express';
import { AppModule, ObserveInstrument } from './app.module.js';
import { GlobalHttpExceptionFilter } from '@shared/http/global-http-exception.filter.js';

function configureWebServing(app: NestExpressApplication): void {
  const webDistDir = resolve(
    process.env.WEB_DIST_DIR ?? join(import.meta.dirname, '../../web/dist'),
  );
  const indexHtml = join(webDistDir, 'index.html');
  if (!existsSync(indexHtml)) return;

  app.useStaticAssets(webDistDir, {
    index: false,
    setHeaders: (response, filePath) => {
      const normalizedPath = filePath.replaceAll('\\', '/');
      response.setHeader(
        'Cache-Control',
        normalizedPath.includes('/assets/')
          ? 'public, max-age=31536000, immutable'
          : 'public, max-age=3600',
      );
    },
  });

  app.use(
    (request: Request, response: Response, next: NextFunction): void => {
      const { method, path } = request;
      const isPageRequest =
        (method === 'GET' || method === 'HEAD') &&
        path !== '/api' &&
        !path.startsWith('/api/') &&
        !path.includes('.');
      if (!isPageRequest) {
        next();
        return;
      }

      response.setHeader('Cache-Control', 'no-cache');
      response.sendFile(indexHtml);
    },
  );
}

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    instrument: ObserveInstrument,
  });
  app.useGlobalFilters(new GlobalHttpExceptionFilter());
  app.setGlobalPrefix('api');
  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: '1',
  });
  app.enableShutdownHooks();
  app.set('trust proxy', 1);

  const allowedOrigins = process.env.CORS_ORIGINS
    ?.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.enableCors({
    origin: allowedOrigins?.length ? allowedOrigins : false,
  });

  configureWebServing(app);

  const port = Number(process.env.PORT ?? 3000);
  await app.listen(port, '0.0.0.0');
}
await bootstrap();
