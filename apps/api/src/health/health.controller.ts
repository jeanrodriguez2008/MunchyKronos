import { Controller, Get, HttpCode, HttpStatus } from '@nestjs/common';
import { PrismaService } from '../shared/prisma/prisma.service';
import { Public } from '../shared/security/decorators/public.decorator';

@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Public()
  @Get()
  @HttpCode(HttpStatus.OK)
  async check() {
    let dbStatus: 'connected' | 'degraded' = 'connected';
    const startedAt = Date.now();

    try {
      await this.prisma.ping();
    } catch {
      dbStatus = 'degraded';
    }

    return {
      status: 'ok',
      service: 'munchykronos-api',
      db: dbStatus,
      latencyMs: Date.now() - startedAt,
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
    };
  }
}
