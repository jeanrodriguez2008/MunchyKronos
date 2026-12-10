import { Injectable } from '@nestjs/common';
import { Prisma, Role } from '@prisma/client';
import { AuditLogInput, AuditLoggerPort } from '../domain/audit-logger.port';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PrismaAuditLoggerAdapter implements AuditLoggerPort {
  constructor(private readonly prisma: PrismaService) {}

  async record(entry: AuditLogInput): Promise<void> {
    await this.prisma.auditLog.create({
      data: {
        actorId: entry.actorId,
        actorRole: entry.actorRole as Role,
        action: entry.action,
        entityType: entry.entityType,
        entityId: entry.entityId,
        departmentId: entry.departmentId ?? null,
        reason: entry.reason ?? null,
        previousState: (entry.previousState ?? Prisma.JsonNull) as Prisma.InputJsonValue,
        newState: (entry.newState ?? Prisma.JsonNull) as Prisma.InputJsonValue,
        ipAddress: entry.ipAddress ?? null,
      },
    });
  }
}
