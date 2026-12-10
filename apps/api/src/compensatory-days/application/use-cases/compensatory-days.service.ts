import { Inject, Injectable } from '@nestjs/common';
import {
  AUDIT_LOGGER_PORT,
  AuditLoggerPort,
} from '../../../shared/domain/audit-logger.port';
import {
  ForbiddenDomainError,
  NotFoundDomainError,
  ValidationDomainError,
} from '../../../shared/domain/domain.error';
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
    @Inject(AUDIT_LOGGER_PORT)
    private readonly auditLogger: AuditLoggerPort,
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
      policy,
    });

    const result = await this.repo.certifyWorkRecordAndCreditBalance(
      domainRecord,
      actor.userId,
    );

    await this.auditLogger.record({
      actorId: actor.userId,
      actorRole: actor.role,
      action: 'COMPENSATORY_CERTIFIED',
      entityType: 'CompensatoryWorkRecord',
      entityId: result.record.id ?? '',
      departmentId: employee.departmentId,
      reason: input.justification,
      newState: {
        employeeId: employee.id,
        workDate: workDate.toISOString().slice(0, 10),
        dayType: input.dayType,
        daysGenerated: result.record.daysGenerated,
        balanceAfter: result.balance.availableBalance,
      },
    });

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

    await this.auditLogger.record({
      actorId: actor.userId,
      actorRole: actor.role,
      action: 'COMPENSATORY_VOIDED',
      entityType: 'CompensatoryWorkRecord',
      entityId: recordId,
      departmentId: existing.departmentId,
      reason,
      previousState: { status: previousStatus, daysGenerated: existing.daysGenerated },
      newState: { status: 'VOIDED', daysRemaining: 0 },
    });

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

    await this.auditLogger.record({
      actorId: actor.userId,
      actorRole: actor.role,
      action: 'COMPENSATORY_ADJUSTED',
      entityType: 'CompensatoryBalance',
      entityId: input.employeeId,
      departmentId: employee.departmentId,
      reason: input.reason.trim(),
      newState: { deltaDays: input.deltaDays, availableBalance: updated.availableBalance },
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
    await this.auditLogger.record({
      actorId: actor.userId,
      actorRole: actor.role,
      action: 'COMPENSATORY_POLICY_UPDATED',
      entityType: 'CompensatoryPolicy',
      entityId: saved.id,
      departmentId: saved.departmentId,
      newState: {
        expiryDays: saved.expiryDays,
        allowHalfDay: saved.allowHalfDay,
        maxCarryOverDays: saved.maxCarryOverDays,
      },
    });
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
