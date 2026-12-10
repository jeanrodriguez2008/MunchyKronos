import { Global, Module } from '@nestjs/common';
import { AUDIT_LOGGER_PORT } from './domain/audit-logger.port';
import { PrismaAuditLoggerAdapter } from './infrastructure/prisma-audit-logger.adapter';
import { PrismaModule } from './prisma/prisma.module';
import { JwtAuthGuard } from './security/guards/jwt-auth.guard';
import { PermissionsGuard } from './security/guards/permissions.guard';
import { RolesGuard } from './security/guards/roles.guard';

@Global()
@Module({
  imports: [PrismaModule],
  providers: [
    JwtAuthGuard,
    RolesGuard,
    PermissionsGuard,
    {
      provide: AUDIT_LOGGER_PORT,
      useClass: PrismaAuditLoggerAdapter,
    },
  ],
  exports: [JwtAuthGuard, RolesGuard, PermissionsGuard, AUDIT_LOGGER_PORT],
})
export class SharedModule {}
