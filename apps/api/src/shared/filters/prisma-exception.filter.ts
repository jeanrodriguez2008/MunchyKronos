import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Response } from 'express';

@Catch(Prisma.PrismaClientKnownRequestError)
export class PrismaExceptionFilter implements ExceptionFilter<Prisma.PrismaClientKnownRequestError> {
  private readonly logger = new Logger(PrismaExceptionFilter.name);

  catch(exception: Prisma.PrismaClientKnownRequestError, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Error de persistencia en la base de datos.';

    if (exception.code === 'P2002') {
      status = HttpStatus.CONFLICT;
      const target = Array.isArray(exception.meta?.target)
        ? exception.meta?.target.join(', ')
        : 'campo único';
      message = `Ya existe un registro con el mismo valor para: ${target}.`;
    } else if (exception.code === 'P2025') {
      status = HttpStatus.NOT_FOUND;
      message = 'El registro solicitado no existe o fue eliminado.';
    } else if (exception.code === 'P2003') {
      status = HttpStatus.BAD_REQUEST;
      message = 'Referencia inválida hacia una entidad relacionada.';
    } else {
      this.logger.error(`Prisma error ${exception.code}: ${exception.message}`);
    }

    response.status(status).json({
      statusCode: status,
      error: `DB_${exception.code}`,
      message,
      timestamp: new Date().toISOString(),
    });
  }
}
