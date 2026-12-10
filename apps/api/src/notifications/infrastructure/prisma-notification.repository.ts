import { Injectable } from '@nestjs/common';
import { CompensatoryRecordStatus, NotificationType } from '@prisma/client';
import { PrismaService } from '../../shared/prisma/prisma.service';
import {
  CreateNotificationInput,
  EmployeeUserRef,
  NotificationEntity,
} from '../domain/notification.entity';
import {
  ExpiredNotification,
  NotificationRepositoryPort,
} from '../application/ports/notification-repository.port';

@Injectable()
export class PrismaNotificationRepository implements NotificationRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async listForUser(userId: string): Promise<NotificationEntity[]> {
    const rows = await this.prisma.notification.findMany({
      where: { recipientId: userId },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return rows.map((r) => this.toDomain(r));
  }

  async unreadCount(userId: string): Promise<number> {
    return this.prisma.notification.count({
      where: { recipientId: userId, readAt: null },
    });
  }

  async markAsRead(userId: string, id: string): Promise<void> {
    await this.prisma.notification.updateMany({
      where: { id, recipientId: userId, readAt: null },
      data: { readAt: new Date() },
    });
  }

  async markAllAsRead(userId: string): Promise<void> {
    await this.prisma.notification.updateMany({
      where: { recipientId: userId, readAt: null },
      data: { readAt: new Date() },
    });
  }

  async create(input: CreateNotificationInput): Promise<void> {
    await this.prisma.notification.create({
      data: {
        recipientId: input.recipientId,
        type: input.type as NotificationType,
        title: input.title,
        body: input.body,
        entityType: input.entityType ?? null,
        entityId: input.entityId ?? null,
      },
    });
  }

  async createMany(inputs: CreateNotificationInput[]): Promise<void> {
    if (inputs.length === 0) return;
    await this.prisma.notification.createMany({
      data: inputs.map((input) => ({
        recipientId: input.recipientId,
        type: input.type as NotificationType,
        title: input.title,
        body: input.body,
        entityType: input.entityType ?? null,
        entityId: input.entityId ?? null,
      })),
    });
  }

  async getDepartmentManagerUserIds(departmentId: string): Promise<string[]> {
    const managers = await this.prisma.departmentManager.findMany({
      where: { departmentId },
      select: { userId: true },
    });
    return managers.map((m) => m.userId);
  }

  async findEmployeeUser(employeeId: string): Promise<EmployeeUserRef | null> {
    const emp = await this.prisma.employee.findUnique({
      where: { id: employeeId },
      select: { userId: true, firstName: true, lastName: true },
    });
    if (!emp || !emp.userId) return null;
    return { userId: emp.userId, fullName: `${emp.firstName} ${emp.lastName}` };
  }

  async sweepExpiredCompensatories(): Promise<ExpiredNotification[]> {
    const since = subtractBusinessDays(new Date(), 5);
    const expiredRecords = await this.prisma.compensatoryWorkRecord.findMany({
      where: {
        status: CompensatoryRecordStatus.CERTIFIED,
        daysRemaining: { gt: 0 },
        workDate: { lt: since },
      },
      select: { id: true, employeeId: true, departmentId: true },
    });

    const created: ExpiredNotification[] = [];
    for (const rec of expiredRecords) {
      const alreadyNotified = await this.prisma.notification.findFirst({
        where: {
          type: NotificationType.COMPENSATORY_EXPIRED,
          entityType: 'CompensatoryWorkRecord',
          entityId: rec.id,
        },
        select: { id: true },
      });
      if (alreadyNotified) continue;

      const [emp, managerIds] = await Promise.all([
        this.findEmployeeUser(rec.employeeId),
        this.getDepartmentManagerUserIds(rec.departmentId),
      ]);

      const recipients = new Set<string>([
        ...(emp ? [emp.userId] : []),
        ...managerIds,
      ]);

      const name = emp?.fullName ?? 'Un trabajador';
      const title = 'Día compensatorio vencido';
      const body = `${name} no ha disfrutado su día compensatorio dentro de los 5 días hábiles.`;

      await this.createMany(
        Array.from(recipients).map((recipientId) => ({
          recipientId,
          type: 'COMPENSATORY_EXPIRED' as const,
          title,
          body,
          entityType: 'CompensatoryWorkRecord',
          entityId: rec.id,
        })),
      );

      for (const recipientId of recipients) {
        created.push({ recipientId, title, body });
      }
    }

    return created;
  }

  private toDomain(r: {
    id: string;
    recipientId: string;
    type: string;
    title: string;
    body: string;
    entityType: string | null;
    entityId: string | null;
    readAt: Date | null;
    createdAt: Date;
  }): NotificationEntity {
    return {
      id: r.id,
      recipientId: r.recipientId,
      type: r.type as NotificationType,
      title: r.title,
      body: r.body,
      entityType: r.entityType,
      entityId: r.entityId,
      readAt: r.readAt,
      createdAt: r.createdAt,
    };
  }
}

function subtractBusinessDays(date: Date, n: number): Date {
  const d = new Date(date);
  let count = 0;
  while (count < n) {
    d.setUTCDate(d.getUTCDate() - 1);
    const dow = d.getUTCDay();
    if (dow !== 0 && dow !== 6) count++;
  }
  return d;
}
