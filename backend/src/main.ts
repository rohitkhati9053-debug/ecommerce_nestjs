import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import { randomUUID } from 'node:crypto';
import { NextFunction, Request, Response } from 'express';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { GlobalExceptionFilter } from './common/filters/http-exception.filter';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);
  const frontendOrigin = config.getOrThrow<string>('FRONTEND_ORIGIN');
  app.use(helmet());
  app.use(cookieParser());
  app.use((request: Request, response: Response, next: NextFunction) => {
    const requestId = randomUUID();
    const cookies = request.cookies as Record<string, string> | undefined;
    response.locals.requestId = requestId;
    response.setHeader('X-Request-Id', requestId);
    if (cookies?.access_token || cookies?.refresh_token)
      response.setHeader('Cache-Control', 'no-store, private');
    next();
  });
  app.use((request: Request, response: Response, next: NextFunction) => {
    const origin = request.get('origin');
    const isUnsafe = !['GET', 'HEAD', 'OPTIONS'].includes(request.method);
    if (isUnsafe && origin && origin !== frontendOrigin) {
      const locals = response.locals as { requestId?: string };
      response.status(403).json({
        statusCode: 403,
        message: 'Cross-origin request blocked',
        error: 'Forbidden',
        requestId: locals.requestId,
      });
      return;
    }
    next();
  });
  app.enableCors({ origin: frontendOrigin, credentials: true });
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );
  app.useGlobalFilters(new GlobalExceptionFilter());
  if (config.get<string>('NODE_ENV') !== 'production') {
    const swagger = new DocumentBuilder()
      .setTitle('Ecommerce API')
      .setDescription('API for catalog, cart, checkout, and order management')
      .setVersion('1.0')
      .addCookieAuth('access_token')
      .build();
    SwaggerModule.setup('api/docs', app, SwaggerModule.createDocument(app, swagger));
  }
  await app.listen(config.get<number>('PORT', 4000));
}

void bootstrap();
