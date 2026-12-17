import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

interface ErrorBody {
  message?: string | string[];
  error?: string;
}

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const request = host.switchToHttp().getRequest<Request>();
    const status =
      exception instanceof HttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;
    const body = exception instanceof HttpException ? exception.getResponse() : null;
    if (!(exception instanceof HttpException)) {
      this.logger.error(
        'Unhandled request exception',
        exception instanceof Error ? exception.stack : String(exception),
      );
    }
    const details = typeof body === 'object' && body !== null ? (body as ErrorBody) : {};
    const locals = response.locals as { requestId?: string };
    response.status(status).json({
      statusCode: status,
      message:
        details.message ??
        (status === 500
          ? 'Internal server error'
          : typeof body === 'string'
            ? body
            : 'Request failed'),
      error: details.error ?? HttpStatus[status],
      path: request.path,
      timestamp: new Date().toISOString(),
      requestId: locals.requestId,
    });
  }
}
