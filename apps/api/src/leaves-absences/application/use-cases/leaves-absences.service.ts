import { Inject, Injectable } from '@nestjs/common';
import { toUtcMidnight } from '../../../compensatory-days/domain/factories/compensatory-record.factory';
import { NotificationsService } from '../../../notifications/application/use-cases/notifications.service';
import {
  ConflictDomainError,
  ForbiddenDomainError,
  NotFoundDomainError,
} from '../../../shared/domain/domain.error';
import {
  AuthenticatedUser,
  canAccessDepartment,
} from '../../../shared/security/authenticated-user.interface';
import { LeaveRequestFactory } from '../../domain/factories/leave-request.factory';
import {
  DurationType,
  LeaveClassification,
  PersonalReasonCategory,
} from '../../domain/value-objects/leave.vo';
import {
  LEAVE_REPOSITORY_PORT,
  LeaveFilter,
  LeaveRepositoryPort,
} from '../ports/leave-repository.port';

@Injectable()
export class LeavesAbsencesService {
  constructor(
    @Inject(LEAVE_REPOSITORY_PORT)
    private readonly repo: LeaveRepositoryPort,
    private readonly notifications: NotificationsService,
  ) {}

  async list(actor: AuthenticatedUser, filter: LeaveFilter) {
    if (actor.role === 'EMPLOYEE') {
      if (!actor.employeeId) return [];
      return this.repo.list({ ...filter, employeeId: actor.employeeId });
    }

    if (actor.role === 'AREA_MANAGER') {
      if (filter.departmentId && !actor.managedDepartmentIds.includes(filter.departmentId)) {
        throw new ForbiddenDomainError('Departamento fuera de su alcance.');
      }
      return this.repo.list({
        ...filter,
        departmentIds: filter.departmentId
          ? [filter.departmentId]
          : actor.managedDepartmentIds,
      });
    }

    return this.repo.list(filter);
  }

  async submitRequest(
    actor: AuthenticatedUser,
    input: {
      employeeId?: string;
      classification: LeaveClassification;
      startDate: Date;
      endDate: Date;
      durationType: DurationType;
      startTime?: string | null;
      endTime?: string | null;
      reasonCategory: PersonalReasonCategory;
      reasonDetail: string;
      attachmentUrl?: string | null;
      attachmentName?: string | null;
      overrideReason?: string | null;
    },
  ) {
    const targetEmployeeId =
      actor.role === 'EMPLOYEE' ? actor.employeeId : (input.employeeId ?? actor.employeeId);

    if (!targetEmployeeId) {
      throw new NotFoundDomainError('El usuario autenticado no tiene ficha de trabajador.');
    }

    if (actor.role === 'EMPLOYEE' && targetEmployeeId !== actor.employeeId) {
      throw new ForbiddenDomainError('Solo puede crear solicitudes para su propia ficha.');
    }

    const employee = await this.repo.getEmployeeContext(targetEmployeeId);
    if (!employee || !employee.isActive) {
      throw new NotFoundDomainError('Trabajador no encontrado o inactivo.');
    }

    if (actor.role === 'AREA_MANAGER' && !canAccessDepartment(actor, employee.departmentId)) {
      throw new ForbiddenDomainError('Trabajador fuera de su(s) departamento(s).');
    }

    const startDate = toUtcMidnight(input.startDate);
    const endDate = toUtcMidnight(input.endDate);

    const [hasOverlap, holidays, blockedReason] = await Promise.all([
      this.repo.hasOverlappingActiveLeave(employee.id, startDate, endDate),
      this.repo.getActiveHolidayIsoDates(startDate, endDate),
      input.classification === 'COMPENSATORIO_DISFRUTADO'
        ? this.repo.findBlockedDateReason(employee.departmentId, startDate, endDate)
        : Promise.resolve(null),
    ]);

    if (hasOverlap) {
      throw new ConflictDomainError(
        'Ya existe una solicitud pendiente o aprobada para el trabajador en ese rango de fechas.',
      );
    }

    const bypassExpiryOverride =
      input.classification === 'COMPENSATORIO_DISFRUTADO' &&
      actor.role === 'ADMIN' &&
      !!input.overrideReason &&
      input.overrideReason.trim().length >= 5;

    const enjoyableCompensatoryBalance =
      input.classification === 'COMPENSATORIO_DISFRUTADO'
        ? await this.repo.getEnjoyableCompensatoryBalance(employee.id)
        : undefined;

    const entity = LeaveRequestFactory.create({
      employeeId: employee.id,
      departmentId: employee.departmentId,
      dailyScheduledHours: employee.dailyScheduledHours,
      availableCompensatoryBalance: employee.availableCompensatoryBalance,
      enjoyableCompensatoryBalance,
      bypassExpiryOverride,
      overrideReason: input.overrideReason ?? null,
      classification: input.classification,
      origin: actor.role === 'ADMIN' && input.employeeId ? 'ADMIN_ENTRY' : 'EMPLOYEE_REQUEST',
      startDate,
      endDate,
      durationType: input.durationType,
      startTime: input.startTime,
      endTime: input.endTime,
      reasonCategory: input.reasonCategory,
      reasonDetail: input.reasonDetail,
      attachmentUrl: input.attachmentUrl,
      attachmentName: input.attachmentName,
      createdById: actor.userId,
      holidayIsoDates: holidays,
      blockedDateReason: blockedReason,
    });

    const created = await this.repo.create(entity);

    if (created.id) {
      await this.notifications.notifyLeaveSubmitted(
        employee.id,
        employee.departmentId,
        created.id,
      );
    }

    return created;
  }

  async registerUnplannedAbsence(
    actor: AuthenticatedUser,
    input: {
      employeeId: string;
      classification: 'AUSENCIA_INJUSTIFICADA' | 'REPOSO_MEDICO';
      startDate: Date;
      endDate: Date;
      durationType: DurationType;
      startTime?: string | null;
      endTime?: string | null;
      reasonCategory: PersonalReasonCategory;
      reasonDetail: string;
      attachmentUrl?: string | null;
      attachmentName?: string | null;
    },
  ) {
    const employee = await this.repo.getEmployeeContext(input.employeeId);
    if (!employee || !employee.isActive) {
      throw new NotFoundDomainError('Trabajador no encontrado o inactivo.');
    }

    if (actor.role !== 'ADMIN' && !canAccessDepartment(actor, employee.departmentId)) {
      throw new ForbiddenDomainError(
        'Solo puede registrar inasistencias para personal de su(s) departamento(s).',
      );
    }

    const startDate = toUtcMidnight(input.startDate);
    const endDate = toUtcMidnight(input.endDate);

    const [hasOverlap, holidays] = await Promise.all([
      this.repo.hasOverlappingActiveLeave(employee.id, startDate, endDate),
      this.repo.getActiveHolidayIsoDates(startDate, endDate),
    ]);

    if (hasOverlap) {
      throw new ConflictDomainError(
        'Existe otro permiso o ausencia activa en las fechas indicadas.',
      );
    }

    const entity = LeaveRequestFactory.create({
      employeeId: employee.id,
      departmentId: employee.departmentId,
      dailyScheduledHours: employee.dailyScheduledHours,
      availableCompensatoryBalance: employee.availableCompensatoryBalance,
      classification: input.classification,
      origin: 'MANAGER_UNPLANNED_ABSENCE',
      startDate,
      endDate,
      durationType: input.durationType,
      startTime: input.startTime,
      endTime: input.endTime,
      reasonCategory: input.reasonCategory,
      reasonDetail: input.reasonDetail,
      attachmentUrl: input.attachmentUrl,
      attachmentName: input.attachmentName,
      createdById: actor.userId,
      holidayIsoDates: holidays,
    });

    const created = await this.repo.create(entity);

    

    return created;
  }

  async reviewRequest(
    actor: AuthenticatedUser,
    requestId: string,
    input: { decision: 'APPROVED' | 'REJECTED'; reviewComment?: string },
  ) {
    const entity = await this.repo.findById(requestId);
    if (!entity) {
      throw new NotFoundDomainError('Solicitud no encontrada.');
    }

    if (actor.role !== 'ADMIN' && !canAccessDepartment(actor, entity.departmentId)) {
      throw new ForbiddenDomainError(
        'No tiene permiso para revisar solicitudes fuera de su departamento.',
      );
    }

    if (input.decision === 'APPROVED') {
      entity.approve(actor.userId, actor.employeeId, input.reviewComment);
      const updated = await this.repo.approveAndDebitIfCompensatory(entity);

      await this.notifications.notifyLeaveReviewed(entity.employeeId, 'APPROVED', requestId);

      return updated;
    }

    entity.reject(actor.userId, actor.employeeId, input.reviewComment ?? '');
    const rejected = await this.repo.updateReviewStatus(entity);

    await this.notifications.notifyLeaveReviewed(entity.employeeId, 'REJECTED', requestId);

    return rejected;
  }

  async cancelRequest(actor: AuthenticatedUser, requestId: string) {
    const entity = await this.repo.findById(requestId);
    if (!entity) {
      throw new NotFoundDomainError('Solicitud no encontrada.');
    }

    entity.cancelByOwner(actor.employeeId, actor.role === 'ADMIN');
    const updated = await this.repo.updateReviewStatus(entity);

    
    return updated;
  }

  async voidRequest(actor: AuthenticatedUser, requestId: string, reason: string) {
    const entity = await this.repo.findById(requestId);
    if (!entity) {
      throw new NotFoundDomainError('Solicitud no encontrada.');
    }

    const previousStatus = entity.status;
    entity.voidByAdmin(actor.userId, reason);

    const updated = await this.repo.voidAndRefundIfCompensatory(entity, previousStatus);

    

    return updated;
  }
}
