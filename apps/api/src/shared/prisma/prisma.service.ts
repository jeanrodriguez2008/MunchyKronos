import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

/**
 * Servicio central de Prisma optimizado para PostgreSQL en Neon Tech
 * con connection pooling (?pgbouncer=true).
 */
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  constructor() {
    super({
      log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
    });
  }

  async onModuleInit(): Promise<void> {
    try {
      await this.$connect();
      this.logger.log('Conexión a PostgreSQL (Neon) establecida.');
    } catch (error) {
      // No bloqueamos el arranque inmediato ante cold start de Neon; /health verificará el ping.
      this.logger.warn(
        `No se pudo conectar en el arranque inicial (posible cold start de Neon): ${(error as Error).message}`,
      );
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }

  /**
   * Ping ligero para /health (Render Free wake-up y monitoreo).
   */
  async ping(): Promise<boolean> {
    await this.$queryRaw`SELECT 1`;
    return true;
  }
}
