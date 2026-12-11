import { Inject, Injectable } from '@nestjs/common';
import {
  ForbiddenDomainError,
  NotFoundDomainError,
  ValidationDomainError,
} from '../../../shared/domain/domain.error';
import { NotificationsService } from '../../../notifications/application/use-cases/notifications.service';
import {
  AuthenticatedUser,
  canAccessDepartment,
} from '../../../shared/security/authenticated-user.interface';
import { CompensatoryRecordFactory, toUtcMidnight } from '../../domain/factories/compensatory-record.factory';
import { ShiftDuration, WeekendDayType } from '../../domain/value-objects/compensatory.vo';
import {
  COMPENSATORY_REPOSITORY_PORT,
  CompensatoryRepositoryPort,
  WorkRecordFilter,
} from '../ports/compensatory-repository.port';

@Injectable()
export class CompensatoryDaysService {
  constructor(
    @Inject(COMPENSATORY_REPOSITORY_PORT)
    private readonly repo: CompensatoryRepositoryPort,
    private readonly notifications: NotificationsService,
  ) {}

  async certifyWeekendWork(
    actor: AuthenticatedUser,
    input: {
      employeeId: string;
      workDate: Date;
      dayType: WeekendDayType;
      shiftDuration: ShiftDuration;
      hoursWorked?: number | null;
      justification: string;
    },
  ) {
    const employee = await this.repo.getEmployeeContext(input.employeeId);
    if (!employee || !employee.isActive) {
      throw new NotFoundDomainError('Trabajador no encontrado o inactivo.');
    }

    if (actor.role !== 'ADMIN' && !canAccessDepartment(actor, employee.departmentId)) {
      throw new ForbiddenDomainError(
        'Solo puede certificar trabajo de fin de semana para personal de su(s) departamento(s).',
      );
    }

    const workDate = toUtcMidnight(input.workDate);

    const now = new Date();
    const hoursSinceWork = (now.getTime() - workDate.getTime()) / 3_600_000;
    const registeredLate = hoursSinceWork > 48;

    const [isHoliday, policy] = await Promise.all([
      this.repo.isOfficialHoliday(workDate),
      this.repo.getEffectivePolicy(employee.departmentId),
    ]);

    const domainRecord = CompensatoryRecordFactory.create({
      employeeId: employee.id,
      departmentId: employee.departmentId,
      workDate,
      dayType: input.dayType,
      shiftDuration: input.shiftDuration,
      hoursWorked: input.hoursWorked,
      justification: input.justification,
      certifiedById: actor.userId,
      isOfficialHoliday: isHoliday,
      registeredLate,
      policy,
    });

    const result = await this.repo.certifyWorkRecordAndCreditBalance(
      domainRecord,
      actor.userId,
    );

    const recordId = result.record.id;
    if (recordId) {
      await this.notifications.notifyCompensatoryGenerated(
        employee.id,
        recordId,
        result.record.daysGenerated,
      );
      if (registeredLate) {
        await this.notifications.notifyCompensatoryLate(
          employee.id,
          employee.departmentId,
          recordId,
        );
      }
    }

    return result;
  }

  async voidWorkRecord(actor: AuthenticatedUser, recordId: string, reason: string) {
    const existing = await this.repo.findWorkRecordById(recordId);
    if (!existing) {
      throw new NotFoundDomainError('Registro compensatorio no encontrado.');
    }

    const previousStatus = existing.status;
    existing.markAsVoided(actor.userId, reason);

    const updated = await this.repo.voidWorkRecordAndReverseBalance(existing, actor.userId);

    

    return updated;
  }

  async adjustBalance(
    actor: AuthenticatedUser,
    input: { employeeId: string; deltaDays: number; reason: string },
  ) {
    if (!input.reason || input.reason.trim().length < 5) {
      throw new ValidationDomainError(
        'Debe especificar un motivo detallado para ajustar el saldo compensatorio.',
      );
    }

    const employee = await this.repo.getEmployeeContext(input.employeeId);
    if (!employee) {
      throw new NotFoundDomainError('Trabajador no encontrado.');
    }

    const updated = await this.repo.adjustBalanceManually({
      employeeId: input.employeeId,
      deltaDays: input.deltaDays,
      reason: input.reason.trim(),
      performedById: actor.userId,
    });

    

    return updated;
  }

  async getBalance(actor: AuthenticatedUser, employeeId: string) {
    if (actor.role === 'EMPLOYEE' && actor.employeeId !== employeeId) {
      throw new ForbiddenDomainError(
        'Solo puede consultar su propio saldo de días compensatorios.',
      );
    }

    const employee = await this.repo.getEmployeeContext(employeeId);
    if (!employee) {
      throw new NotFoundDomainError('Trabajador no encontrado.');
    }

    if (actor.role === 'AREA_MANAGER' && !canAccessDepartment(actor, employee.departmentId)) {
      throw new ForbiddenDomainError('Trabajador fuera de su(s) departamento(s).');
    }

    return this.repo.getBalanceWithLedger(employeeId);
  }

  async listRecords(actor: AuthenticatedUser, filter: WorkRecordFilter) {
    if (actor.role === 'EMPLOYEE') {
      if (!actor.employeeId) return [];
      return this.repo.listWorkRecords({
        ...filter,
        employeeId: actor.employeeId,
      });
    }

    if (actor.role === 'AREA_MANAGER') {
      if (filter.departmentId && !actor.managedDepartmentIds.includes(filter.departmentId)) {
        throw new ForbiddenDomainError('Departamento fuera de su alcance.');
      }
      return this.repo.listWorkRecords({
        ...filter,
        departmentIds: filter.departmentId
          ? [filter.departmentId]
          : actor.managedDepartmentIds,
      });
    }

    return this.repo.listWorkRecords(filter);
  }

  async getDepartmentSummary(
    actor: AuthenticatedUser,
    locationId?: string,
    countsOnly = false,
    workersLimit?: number,
  ) {
    if (actor.role === 'EMPLOYEE') {
      throw new ForbiddenDomainError('No tiene acceso al resumen del área.');
    }

    if (actor.role === 'AREA_MANAGER' && actor.managedDepartmentIds.length === 0) {
      return {
        totalGenerated: 0,
        totalUsed: 0,
        totalAvailable: 0,
        pendingEnjoymentCount: 0,
        overdueCount: 0,
        workers: [],
      };
    }

    const departmentIds = actor.role === 'ADMIN' ? [] : actor.managedDepartmentIds;

    if (countsOnly) {
      const counts = await this.repo.getDepartmentCompensatoryCounts(
        departmentIds,
        locationId,
      );
      return {
        totalGenerated: 0,
        totalUsed: 0,
        totalAvailable: 0,
        pendingEnjoymentCount: counts.pendingEnjoymentCount,
        overdueCount: counts.overdueCount,
        workers: [],
      };
    }

    return this.repo.getDepartmentCompensatorySummary(
      departmentIds,
      locationId,
      workersLimit,
    );
  }

  listPolicies() {
    return this.repo.listPolicies();
  }

  async upsertPolicy(
    actor: AuthenticatedUser,
    input: {
      departmentId: string | null;
      expiryDays: number | null;
      allowHalfDay: boolean;
      maxCarryOverDays: number | null;
    },
  ) {
    const saved = await this.repo.upsertPolicy(input);
    
    return saved;
  }

  listBlockedDates(departmentId?: string) {
    return this.repo.listBlockedDates(departmentId);
  }

  async createBlockedDate(
    actor: AuthenticatedUser,
    input: {
      departmentId: string | null;
      startDate: Date;
      endDate: Date;
      reason: string;
    },
  ) {
    const startDate = toUtcMidnight(input.startDate);
    const endDate = toUtcMidnight(input.endDate);
    if (endDate.getTime() < startDate.getTime()) {
      throw new ValidationDomainError(
        'La fecha fin del bloqueo no puede ser anterior a la fecha de inicio.',
      );
    }

    if (actor.role === 'AREA_MANAGER') {
      if (!input.departmentId || !actor.managedDepartmentIds.includes(input.departmentId)) {
        throw new ForbiddenDomainError(
          'Los responsables de área solo pueden bloquear fechas en sus departamentos asignados.',
        );
      }
    }

    return this.repo.createBlockedDate({
      departmentId: input.departmentId,
      startDate,
      endDate,
      reason: input.reason.trim(),
      createdById: actor.userId,
    });
  }

  async deleteBlockedDate(actor: AuthenticatedUser, id: string) {
    const existing = await this.repo.findBlockedDateById(id);
    if (!existing) {
      throw new NotFoundDomainError('Fecha bloqueada no encontrada.');
    }

    if (actor.role === 'AREA_MANAGER') {
      if (!existing.departmentId || !actor.managedDepartmentIds.includes(existing.departmentId)) {
        throw new ForbiddenDomainError('No puede eliminar bloqueos fuera de su departamento.');
      }
    }

    await this.repo.deleteBlockedDate(id);
  }

  listHolidays() {
    return this.repo.listHolidays();
  }

  createHoliday(date: Date, name: string) {
    return this.repo.createHoliday(toUtcMidnight(date), name.trim());
  }

  deleteHoliday(id: string) {
    return this.repo.deleteHoliday(id);
  }
}
