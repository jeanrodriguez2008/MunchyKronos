import { Inject, Injectable } from '@nestjs/common';
import { NotificationEntity } from '../../domain/notification.entity';
import {
  NOTIFICATION_REPOSITORY_PORT,
  NotificationRepositoryPort,
} from '../ports/notification-repository.port';
import { PushService } from './push.service';

@Injectable()
export class NotificationsService {
  constructor(
    @Inject(NOTIFICATION_REPOSITORY_PORT)
    private readonly repo: NotificationRepositoryPort,
    private readonly push: PushService,
  ) {}

  listForUser(userId: string): Promise<NotificationEntity[]> {
    return this.repo.listForUser(userId);
  }

  unreadCount(userId: string): Promise<number> {
    return this.repo.unreadCount(userId);
  }

  markAsRead(userId: string, id: string): Promise<void> {
    return this.repo.markAsRead(userId, id);
  }

  markAllAsRead(userId: string): Promise<void> {
    return this.repo.markAllAsRead(userId);
  }

  async notifyLeaveSubmitted(employeeId: string, departmentId: string, leaveId: string) {
    const [emp, managerIds] = await Promise.all([
      this.repo.findEmployeeUser(employeeId),
      this.repo.getDepartmentManagerUserIds(departmentId),
    ]);
    if (managerIds.length === 0) return;

    const name = emp?.fullName ?? 'Un trabajador';
    const title = 'Nueva solicitud de permiso';
    const body = `${name} envió una solicitud de permiso pendiente de revisión.`;

    await this.repo.createMany(
      managerIds.map((recipientId) => ({
        recipientId,
        type: 'LEAVE_SUBMITTED' as const,
        title,
        body,
        entityType: 'LeaveAbsenceRequest',
        entityId: leaveId,
      })),
    );

    await this.pushTo(managerIds, title, body);
  }

  async notifyLeaveReviewed(
    employeeId: string,
    decision: 'APPROVED' | 'REJECTED',
    leaveId: string,
  ) {
    const emp = await this.repo.findEmployeeUser(employeeId);
    if (!emp) return;

    const title = decision === 'APPROVED' ? 'Permiso aprobado' : 'Permiso rechazado';
    const body =
      decision === 'APPROVED'
        ? 'Tu solicitud de permiso fue aprobada.'
        : 'Tu solicitud de permiso fue rechazada.';

    await this.repo.create({
      recipientId: emp.userId,
      type: decision === 'APPROVED' ? 'LEAVE_APPROVED' : 'LEAVE_REJECTED',
      title,
      body,
      entityType: 'LeaveAbsenceRequest',
      entityId: leaveId,
    });

    await this.push.sendToUser(emp.userId, { title, body });
  }

  async notifyCompensatoryGenerated(
    employeeId: string,
    recordId: string,
    daysGenerated: number,
  ) {
    const emp = await this.repo.findEmployeeUser(employeeId);
    if (!emp) return;

    const title = 'Día compensatorio generado';
    const body = `Se te generó ${daysGenerated} día(s) compensatorio(s). Disfrútalos dentro de los 5 días hábiles.`;

    await this.repo.create({
      recipientId: emp.userId,
      type: 'COMPENSATORY_GENERATED',
      title,
      body,
      entityType: 'CompensatoryWorkRecord',
      entityId: recordId,
    });

    await this.push.sendToUser(emp.userId, { title, body });
  }

  async notifyCompensatoryLate(employeeId: string, departmentId: string, recordId: string) {
    const [emp, managerIds] = await Promise.all([
      this.repo.findEmployeeUser(employeeId),
      this.repo.getDepartmentManagerUserIds(departmentId),
    ]);
    if (managerIds.length === 0) return;

    const name = emp?.fullName ?? 'Un trabajador';
    const title = 'Registro fuera del lapso de 48 horas';
    const body = `${name} registró una jornada de fin de semana/feriado fuera del lapso de 48 horas.`;

    await this.repo.createMany(
      managerIds.map((recipientId) => ({
        recipientId,
        type: 'COMPENSATORY_LATE' as const,
        title,
        body,
        entityType: 'CompensatoryWorkRecord',
        entityId: recordId,
      })),
    );

    await this.pushTo(managerIds, title, body);
  }

  async sweepExpiredCompensatories(): Promise<number> {
    const created = await this.repo.sweepExpiredCompensatories();
    for (const n of created) {
      await this.push.sendToUser(n.recipientId, { title: n.title, body: n.body });
    }
    return created.length;
  }

  private async pushTo(recipientIds: string[], title: string, body: string) {
    for (const userId of new Set(recipientIds)) {
      await this.push.sendToUser(userId, { title, body });
    }
  }
}
