import { Injectable } from '@nestjs/common';
import {
  CompensatoryRecordStatus,
  LedgerEntryType,
  Prisma,
  ShiftDuration,
  WeekendDayType,
} from '@prisma/client';
import {
  ConflictDomainError,
  NotFoundDomainError,
} from '../../shared/domain/domain.error';
import { PrismaService } from '../../shared/prisma/prisma.service';
import {
  CompensatoryRepositoryPort,
  DepartmentCompensatorySummary,
  DepartmentCompensatoryWorker,
  WorkRecordFilter,
} from '../application/ports/compensatory-repository.port';
import {
  BlockedDateEntity,
  CompensatoryBalanceEntity,
  CompensatoryLedgerRecord,
  CompensatoryPolicyEntity,
  CompensatoryWorkRecordEntity,
  HolidayEntity,
} from '../domain/entities/compensatory.entity';
import { CompensatoryMapper } from './mappers/compensatory.mapper';

@Injectable()
export class PrismaCompensatoryRepository implements CompensatoryRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async getEmployeeContext(employeeId: string) {
    return this.prisma.employee.findUnique({
      where: { id: employeeId },
      select: { id: true, departmentId: true, isActive: true },
    });
  }

  async isOfficialHoliday(date: Date): Promise<boolean> {
    const count = await this.prisma.holiday.count({
      where: { date, isActive: true },
    });
    return count > 0;
  }

  async getEffectivePolicy(departmentId: string): Promise<CompensatoryPolicyEntity | null> {
    const deptPolicy = await this.prisma.compensatoryPolicy.findUnique({
      where: { departmentId },
      include: { department: { select: { name: true } } },
    });
    const policy =
      deptPolicy ??
      (await this.prisma.compensatoryPolicy.findFirst({
        where: { departmentId: null },
        include: { department: { select: { name: true } } },
      }));

    if (!policy) return null;
    return {
      id: policy.id,
      departmentId: policy.departmentId,
      departmentName: policy.department?.name ?? null,
      expiryDays: policy.expiryDays,
      allowHalfDay: policy.allowHalfDay,
      maxCarryOverDays: policy.maxCarryOverDays ? Number(policy.maxCarryOverDays) : null,
    };
  }

  async listPolicies(): Promise<CompensatoryPolicyEntity[]> {
    const rows = await this.prisma.compensatoryPolicy.findMany({
      include: { department: { select: { name: true } } },
      orderBy: { departmentId: 'asc' },
    });
    return rows.map((p) => ({
      id: p.id,
      departmentId: p.departmentId,
      departmentName: p.department?.name ?? 'Política Global',
      expiryDays: p.expiryDays,
      allowHalfDay: p.allowHalfDay,
      maxCarryOverDays: p.maxCarryOverDays ? Number(p.maxCarryOverDays) : null,
    }));
  }

  async upsertPolicy(input: {
    departmentId: string | null;
    expiryDays: number | null;
    allowHalfDay: boolean;
    maxCarryOverDays: number | null;
  }): Promise<CompensatoryPolicyEntity> {
    let saved;
    if (input.departmentId) {
      saved = await this.prisma.compensatoryPolicy.upsert({
        where: { departmentId: input.departmentId },
        update: {
          expiryDays: input.expiryDays,
          allowHalfDay: input.allowHalfDay,
          maxCarryOverDays: input.maxCarryOverDays,
        },
        create: input,
        include: { department: { select: { name: true } } },
      });
    } else {
      const existing = await this.prisma.compensatoryPolicy.findFirst({
        where: { departmentId: null },
      });
      saved = existing
        ? await this.prisma.compensatoryPolicy.update({
            where: { id: existing.id },
            data: {
              expiryDays: input.expiryDays,
              allowHalfDay: input.allowHalfDay,
              maxCarryOverDays: input.maxCarryOverDays,
            },
            include: { department: { select: { name: true } } },
          })
        : await this.prisma.compensatoryPolicy.create({
            data: input,
            include: { department: { select: { name: true } } },
          });
    }

    return {
      id: saved.id,
      departmentId: saved.departmentId,
      departmentName: saved.department?.name ?? 'Política Global',
      expiryDays: saved.expiryDays,
      allowHalfDay: saved.allowHalfDay,
      maxCarryOverDays: saved.maxCarryOverDays ? Number(saved.maxCarryOverDays) : null,
    };
  }

  async certifyWorkRecordAndCreditBalance(
    record: CompensatoryWorkRecordEntity,
    performedById: string,
  ): Promise<{ record: CompensatoryWorkRecordEntity; balance: CompensatoryBalanceEntity }> {
    return this.prisma.$transaction(async (tx) => {
      const existingSameDate = await tx.compensatoryWorkRecord.findFirst({
        where: {
          employeeId: record.employeeId,
          workDate: record.workDate,
          status: CompensatoryRecordStatus.CERTIFIED,
        },
      });
      if (existingSameDate) {
        throw new ConflictDomainError(
          'Ya existe una certificación activa para este trabajador en la fecha indicada.',
        );
      }

      const createdRecord = await tx.compensatoryWorkRecord.create({
        data: {
          employeeId: record.employeeId,
          departmentId: record.departmentId,
          workDate: record.workDate,
          dayType: record.dayType as WeekendDayType,
          shiftDuration: record.shiftDuration as ShiftDuration,
          daysGenerated: record.daysGenerated,
          daysRemaining: record.daysRemaining,
          hoursWorked: record.hoursWorked,
          justification: record.justification,
          status: CompensatoryRecordStatus.CERTIFIED,
          registeredLate: record.registeredLate,
          expiresAt: record.expiresAt,
          certifiedById: record.certifiedById,
        },
        include: {
          employee: { select: { firstName: true, lastName: true } },
          department: { select: { name: true } },
        },
      });

      const balanceRow = await this.ensureBalanceRow(tx, record.employeeId);
      const balanceEntity = CompensatoryMapper.toBalanceDomain(balanceRow);
      balanceEntity.applyCredit(record.daysGenerated);

      const updatedBalance = await this.commitBalanceWithVersion(tx, balanceEntity);

      await tx.compensatoryLedgerEntry.create({
        data: {
          employeeId: record.employeeId,
          entryType: LedgerEntryType.CREDIT_WEEKEND_WORK,
          amount: record.daysGenerated,
          balanceAfter: updatedBalance.availableBalance,
          workRecordId: createdRecord.id,
          performedById,
          notes: `Trabajo en ${record.dayType} (${record.shiftDuration}): ${record.justification}`,
        },
      });

      return {
        record: CompensatoryMapper.toWorkRecordDomain(createdRecord),
        balance: updatedBalance,
      };
    });
  }

  async findWorkRecordById(id: string): Promise<CompensatoryWorkRecordEntity | null> {
    const row = await this.prisma.compensatoryWorkRecord.findUnique({
      where: { id },
      include: {
        employee: { select: { firstName: true, lastName: true } },
        department: { select: { name: true } },
      },
    });
    return row ? CompensatoryMapper.toWorkRecordDomain(row) : null;
  }

  async listWorkRecords(filter: WorkRecordFilter): Promise<CompensatoryWorkRecordEntity[]> {
    const where: Prisma.CompensatoryWorkRecordWhereInput = {};
    if (filter.departmentIds) {
      where.departmentId = { in: filter.departmentIds };
    } else if (filter.departmentId) {
      where.departmentId = filter.departmentId;
    }

    if (filter.locationId) {
      const ids = (
        await this.prisma.employee.findMany({
          where: { locationId: filter.locationId },
          select: { id: true },
        })
      ).map((e) => e.id);
      const effective = filter.employeeId
        ? [filter.employeeId].filter((id) => ids.includes(id))
        : ids;
      where.employeeId = { in: effective };
    } else if (filter.employeeId) {
      where.employeeId = filter.employeeId;
    }

    if (filter.status) where.status = filter.status as CompensatoryRecordStatus;
    if (filter.from || filter.to) {
      where.workDate = {
        ...(filter.from ? { gte: filter.from } : {}),
        ...(filter.to ? { lte: filter.to } : {}),
      };
    }

    const rows = await this.prisma.compensatoryWorkRecord.findMany({
      where,
      include: {
        employee: { select: { firstName: true, lastName: true } },
        department: { select: { name: true } },
      },
      orderBy: { workDate: 'desc' },
    });

    return rows.map((r) => CompensatoryMapper.toWorkRecordDomain(r));
  }

  async voidWorkRecordAndReverseBalance(
    record: CompensatoryWorkRecordEntity,
    performedById: string,
  ): Promise<CompensatoryWorkRecordEntity> {
    return this.prisma.$transaction(async (tx) => {
      const balanceRow = await this.ensureBalanceRow(tx, record.employeeId);
      const balanceEntity = CompensatoryMapper.toBalanceDomain(balanceRow);
      balanceEntity.reverseVoidCredit(record.daysGenerated);

      const updatedBalance = await this.commitBalanceWithVersion(tx, balanceEntity);

      const updatedRecord = await tx.compensatoryWorkRecord.update({
        where: { id: record.id! },
        data: {
          status: CompensatoryRecordStatus.VOIDED,
          daysRemaining: 0,
          voidedById: record.voidedById,
          voidedAt: record.voidedAt,
          voidReason: record.voidReason,
        },
        include: {
          employee: { select: { firstName: true, lastName: true } },
          department: { select: { name: true } },
        },
      });

      await tx.compensatoryLedgerEntry.create({
        data: {
          employeeId: record.employeeId,
          entryType: LedgerEntryType.REVERSAL_VOID,
          amount: -record.daysGenerated,
          balanceAfter: updatedBalance.availableBalance,
          workRecordId: updatedRecord.id,
          performedById,
          notes: `Anulación de registro compensatorio: ${record.voidReason}`,
        },
      });

      return CompensatoryMapper.toWorkRecordDomain(updatedRecord);
    });
  }

  async adjustBalanceManually(input: {
    employeeId: string;
    deltaDays: number;
    reason: string;
    performedById: string;
  }): Promise<CompensatoryBalanceEntity> {
    return this.prisma.$transaction(async (tx) => {
      const balanceRow = await this.ensureBalanceRow(tx, input.employeeId);
      const balanceEntity = CompensatoryMapper.toBalanceDomain(balanceRow);
      balanceEntity.applyAdminAdjustment(input.deltaDays);

      const updatedBalance = await this.commitBalanceWithVersion(tx, balanceEntity);

      await tx.compensatoryLedgerEntry.create({
        data: {
          employeeId: input.employeeId,
          entryType: LedgerEntryType.ADMIN_ADJUSTMENT,
          amount: input.deltaDays,
          balanceAfter: updatedBalance.availableBalance,
          performedById: input.performedById,
          notes: `Ajuste administrativo: ${input.reason}`,
        },
      });

      return updatedBalance;
    });
  }

  async getBalanceWithLedger(employeeId: string): Promise<{
    balance: CompensatoryBalanceEntity;
    ledger: CompensatoryLedgerRecord[];
  }> {
    const balanceRow = await this.prisma.compensatoryBalance.upsert({
      where: { employeeId },
      update: {},
      create: { employeeId },
    });

    const ledgerRows = await this.prisma.compensatoryLedgerEntry.findMany({
      where: { employeeId },
      orderBy: { createdAt: 'desc' },
      take: 30,
    });

    return {
      balance: CompensatoryMapper.toBalanceDomain(balanceRow),
      ledger: ledgerRows.map((l) => CompensatoryMapper.toLedgerDomain(l)),
    };
  }

  async getDepartmentCompensatorySummary(
    departmentIds: string[],
    locationId?: string,
    workersLimit?: number,
  ): Promise<DepartmentCompensatorySummary> {
    const deptFilter =
      departmentIds.length > 0 ? { departmentId: { in: departmentIds } } : {};

    const employees = await this.prisma.employee.findMany({
      where: {
        ...deptFilter,
        isActive: true,
        ...(locationId ? { locationId } : {}),
      },
      select: {
        id: true,
        employeeCode: true,
        firstName: true,
        lastName: true,
        compensatoryBalance: {
          select: { totalEarned: true, totalUsed: true, availableBalance: true },
        },
      },
      orderBy: { lastName: 'asc' },
    });

    const workers: DepartmentCompensatoryWorker[] = employees.map((e) => ({
      employeeId: e.id,
      employeeCode: e.employeeCode,
      fullName: `${e.firstName} ${e.lastName}`,
      totalEarned: Number(e.compensatoryBalance?.totalEarned ?? 0),
      totalUsed: Number(e.compensatoryBalance?.totalUsed ?? 0),
      availableBalance: Number(e.compensatoryBalance?.availableBalance ?? 0),
      hasOverdue: false,
    }));

    const overdueSince = subtractBusinessDays(new Date(), 5);
    const overdueRecords = await this.prisma.compensatoryWorkRecord.groupBy({
      by: ['employeeId'],
      where: {
        ...deptFilter,
        status: CompensatoryRecordStatus.CERTIFIED,
        daysRemaining: { gt: 0 },
        workDate: { lt: overdueSince },
        ...(employees.length > 0 && locationId
          ? { employeeId: { in: employees.map((e) => e.id) } }
          : {}),
      },
    });

    const overdueEmployeeIds = new Set(overdueRecords.map((r) => r.employeeId));
    for (const w of workers) {
      if (overdueEmployeeIds.has(w.employeeId)) w.hasOverdue = true;
    }

    workers.sort((a, b) => b.availableBalance - a.availableBalance);

    const round = (n: number) => Math.round(n * 100) / 100;
    const limit =
      workersLimit && workersLimit > 0 ? Math.min(workersLimit, workers.length) : workers.length;
    return {
      totalGenerated: round(workers.reduce((s, w) => s + w.totalEarned, 0)),
      totalUsed: round(workers.reduce((s, w) => s + w.totalUsed, 0)),
      totalAvailable: round(workers.reduce((s, w) => s + w.availableBalance, 0)),
      pendingEnjoymentCount: workers.filter((w) => w.availableBalance > 0).length,
      overdueCount: overdueEmployeeIds.size,
      workers: workers.slice(0, limit),
    };
  }

  async getDepartmentCompensatoryCounts(
    departmentIds: string[],
    locationId?: string,
  ): Promise<{ pendingEnjoymentCount: number; overdueCount: number }> {
    const deptFilter =
      departmentIds.length > 0 ? { departmentId: { in: departmentIds } } : {};
    const employeeFilter = {
      ...deptFilter,
      isActive: true,
      ...(locationId ? { locationId } : {}),
    };

    const overdueSince = subtractBusinessDays(new Date(), 5);

    const [pendingEnjoymentCount, overdueGroups] = await Promise.all([
      this.prisma.compensatoryBalance.count({
        where: {
          availableBalance: { gt: 0 },
          employee: employeeFilter,
        },
      }),
      this.prisma.compensatoryWorkRecord.groupBy({
        by: ['employeeId'],
        where: {
          ...deptFilter,
          status: CompensatoryRecordStatus.CERTIFIED,
          daysRemaining: { gt: 0 },
          workDate: { lt: overdueSince },
          ...(locationId ? { employee: { locationId } } : {}),
        },
      }),
    ]);

    return {
      pendingEnjoymentCount,
      overdueCount: overdueGroups.length,
    };
  }

  async listBlockedDates(departmentId?: string): Promise<BlockedDateEntity[]> {
    const rows = await this.prisma.blockedDate.findMany({
      where: departmentId
        ? { OR: [{ departmentId }, { departmentId: null }] }
        : undefined,
      include: { department: { select: { name: true } } },
      orderBy: { startDate: 'asc' },
    });

    return rows.map((r) => ({
      id: r.id,
      departmentId: r.departmentId,
      departmentName: r.department?.name ?? 'Bloqueo Global',
      startDate: r.startDate,
      endDate: r.endDate,
      reason: r.reason,
      createdById: r.createdById,
      createdAt: r.createdAt,
    }));
  }

  async findBlockedDateById(id: string): Promise<BlockedDateEntity | null> {
    const r = await this.prisma.blockedDate.findUnique({
      where: { id },
      include: { department: { select: { name: true } } },
    });
    if (!r) return null;
    return {
      id: r.id,
      departmentId: r.departmentId,
      departmentName: r.department?.name ?? 'Bloqueo Global',
      startDate: r.startDate,
      endDate: r.endDate,
      reason: r.reason,
      createdById: r.createdById,
      createdAt: r.createdAt,
    };
  }

  async createBlockedDate(input: {
    departmentId: string | null;
    startDate: Date;
    endDate: Date;
    reason: string;
    createdById: string;
  }): Promise<BlockedDateEntity> {
    const r = await this.prisma.blockedDate.create({
      data: input,
      include: { department: { select: { name: true } } },
    });
    return {
      id: r.id,
      departmentId: r.departmentId,
      departmentName: r.department?.name ?? 'Bloqueo Global',
      startDate: r.startDate,
      endDate: r.endDate,
      reason: r.reason,
      createdById: r.createdById,
      createdAt: r.createdAt,
    };
  }

  async deleteBlockedDate(id: string): Promise<void> {
    await this.prisma.blockedDate.delete({ where: { id } });
  }

  async hasBlockedDateCollision(
    departmentId: string,
    startDate: Date,
    endDate: Date,
  ): Promise<BlockedDateEntity | null> {
    const collision = await this.prisma.blockedDate.findFirst({
      where: {
        OR: [{ departmentId }, { departmentId: null }],
        startDate: { lte: endDate },
        endDate: { gte: startDate },
      },
      include: { department: { select: { name: true } } },
    });

    if (!collision) return null;
    return {
      id: collision.id,
      departmentId: collision.departmentId,
      departmentName: collision.department?.name ?? 'Bloqueo Global',
      startDate: collision.startDate,
      endDate: collision.endDate,
      reason: collision.reason,
      createdById: collision.createdById,
      createdAt: collision.createdAt,
    };
  }

  async listHolidays(): Promise<HolidayEntity[]> {
    return this.prisma.holiday.findMany({ orderBy: { date: 'asc' } });
  }

  async createHoliday(date: Date, name: string): Promise<HolidayEntity> {
    return this.prisma.holiday.upsert({
      where: { date },
      update: { name, isActive: true },
      create: { date, name },
    });
  }

  async deleteHoliday(id: string): Promise<void> {
    await this.prisma.holiday.delete({ where: { id } });
  }

  private async ensureBalanceRow(tx: Prisma.TransactionClient, employeeId: string) {
    return tx.compensatoryBalance.upsert({
      where: { employeeId },
      update: {},
      create: { employeeId },
    });
  }

  private async commitBalanceWithVersion(
    tx: Prisma.TransactionClient,
    entity: CompensatoryBalanceEntity,
  ): Promise<CompensatoryBalanceEntity> {
    const result = await tx.compensatoryBalance.updateMany({
      where: {
        employeeId: entity.employeeId,
        version: entity.version,
      },
      data: {
        totalEarned: entity.totalEarned,
        totalUsed: entity.totalUsed,
        totalExpired: entity.totalExpired,
        totalVoided: entity.totalVoided,
        availableBalance: entity.availableBalance,
        version: { increment: 1 },
      },
    });

    if (result.count === 0) {
      throw new ConflictDomainError(
        'Conflicto de concurrencia al actualizar el saldo compensatorio. Intente nuevamente.',
      );
    }

    const refreshed = await tx.compensatoryBalance.findUnique({
      where: { employeeId: entity.employeeId },
    });
    if (!refreshed) {
      throw new NotFoundDomainError('Saldo compensatorio no encontrado.');
    }
    return CompensatoryMapper.toBalanceDomain(refreshed);
  }
}

function subtractBusinessDays(date: Date, n: number): Date {
  const d = new Date(date);
  let count = 0;
  while (count < n) {
    d.setUTCDate(d.getUTCDate() - 1);
    const day = d.getUTCDay();
    if (day !== 0 && day !== 6) count++;
  }
  return d;
}
