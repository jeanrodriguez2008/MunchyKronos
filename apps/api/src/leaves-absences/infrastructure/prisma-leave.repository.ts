import { Injectable } from '@nestjs/common';
import {
  CompensatoryRecordStatus,
  DurationType,
  LeaveClassification,
  LeaveOrigin,
  LeaveStatus,
  LedgerEntryType,
  PersonalReasonCategory,
  Prisma,
} from '@prisma/client';
import { roundDays } from '../../compensatory-days/domain/entities/compensatory.entity';
import { CompensatoryMapper } from '../../compensatory-days/infrastructure/mappers/compensatory.mapper';
import {
  ConflictDomainError,
  NotFoundDomainError,
} from '../../shared/domain/domain.error';
import { PrismaService } from '../../shared/prisma/prisma.service';
import {
  LeaveEmployeeContext,
  LeaveFilter,
  LeaveRepositoryPort,
} from '../application/ports/leave-repository.port';
import { LeaveAbsenceRequestEntity } from '../domain/entities/leave-request.entity';
import { LeaveStatus as DomainLeaveStatus } from '../domain/value-objects/leave.vo';
import { LeaveMapper } from './mappers/leave.mapper';

@Injectable()
export class PrismaLeaveRepository implements LeaveRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async getEmployeeContext(employeeId: string): Promise<LeaveEmployeeContext | null> {
    const emp = await this.prisma.employee.findUnique({
      where: { id: employeeId },
      include: { compensatoryBalance: { select: { availableBalance: true } } },
    });
    if (!emp) return null;

    return {
      id: emp.id,
      departmentId: emp.departmentId,
      dailyScheduledHours: Number(emp.dailyScheduledHours),
      isActive: emp.isActive,
      availableCompensatoryBalance: Number(emp.compensatoryBalance?.availableBalance ?? 0),
    };
  }

  async getEnjoyableCompensatoryBalance(employeeId: string): Promise<number> {
    // Saldo "vigente": días generados dentro de los últimos 5 días hábiles y aún no disfrutados.
    const since = subtractBusinessDays(new Date(), 5);
    const records = await this.prisma.compensatoryWorkRecord.findMany({
      where: {
        employeeId,
        status: CompensatoryRecordStatus.CERTIFIED,
        daysRemaining: { gt: 0 },
        workDate: { gte: since },
      },
      select: { daysRemaining: true },
    });
    return roundDays(records.reduce((sum, r) => sum + Number(r.daysRemaining), 0));
  }

  async getActiveHolidayIsoDates(from: Date, to: Date): Promise<Set<string>> {
    const holidays = await this.prisma.holiday.findMany({
      where: {
        isActive: true,
        date: { gte: from, lte: to },
      },
      select: { date: true },
    });
    return new Set(holidays.map((h) => h.date.toISOString().slice(0, 10)));
  }

  async findBlockedDateReason(
    departmentId: string,
    startDate: Date,
    endDate: Date,
  ): Promise<string | null> {
    const collision = await this.prisma.blockedDate.findFirst({
      where: {
        OR: [{ departmentId }, { departmentId: null }],
        startDate: { lte: endDate },
        endDate: { gte: startDate },
      },
      select: { reason: true },
    });
    return collision?.reason ?? null;
  }

  async hasOverlappingActiveLeave(
    employeeId: string,
    startDate: Date,
    endDate: Date,
  ): Promise<boolean> {
    const count = await this.prisma.leaveAbsenceRequest.count({
      where: {
        employeeId,
        status: { in: [LeaveStatus.PENDING, LeaveStatus.APPROVED] },
        startDate: { lte: endDate },
        endDate: { gte: startDate },
      },
    });
    return count > 0;
  }

  async create(entity: LeaveAbsenceRequestEntity): Promise<LeaveAbsenceRequestEntity> {
    const row = await this.prisma.leaveAbsenceRequest.create({
      data: {
        employeeId: entity.employeeId,
        departmentId: entity.departmentId,
        classification: entity.classification as LeaveClassification,
        origin: entity.origin as LeaveOrigin,
        status: entity.status as LeaveStatus,
        startDate: entity.startDate,
        endDate: entity.endDate,
        durationType: entity.durationType as DurationType,
        startTime: entity.startTime,
        endTime: entity.endTime,
        daysRequested: entity.daysRequested,
        hoursRequested: entity.hoursRequested,
        reasonCategory: entity.reasonCategory as PersonalReasonCategory,
        reasonDetail: entity.reasonDetail,
        attachmentUrl: entity.attachmentUrl,
        attachmentName: entity.attachmentName,
        submittedAt: entity.submittedAt,
        createdById: entity.createdById,
        reviewedById: entity.reviewedById,
        reviewedAt: entity.reviewedAt,
        reviewComment: entity.reviewComment,
        responseMinutes: entity.responseMinutes,
        overrideReason: entity.overrideReason,
      },
      include: {
        employee: { select: { firstName: true, lastName: true } },
        department: { select: { name: true } },
      },
    });

    return LeaveMapper.toDomain(row);
  }

  async findById(id: string): Promise<LeaveAbsenceRequestEntity | null> {
    const row = await this.prisma.leaveAbsenceRequest.findUnique({
      where: { id },
      include: {
        employee: { select: { firstName: true, lastName: true } },
        department: { select: { name: true } },
      },
    });
    return row ? LeaveMapper.toDomain(row) : null;
  }

  async list(filter: LeaveFilter): Promise<LeaveAbsenceRequestEntity[]> {
    const where: Prisma.LeaveAbsenceRequestWhereInput = {};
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

    if (filter.status) where.status = filter.status as LeaveStatus;
    if (filter.classification) {
      where.classification = filter.classification as LeaveClassification;
    }
    if (filter.from || filter.to) {
      where.startDate = {
        ...(filter.from ? { gte: filter.from } : {}),
        ...(filter.to ? { lte: filter.to } : {}),
      };
    }

    const rows = await this.prisma.leaveAbsenceRequest.findMany({
      where,
      include: {
        employee: { select: { firstName: true, lastName: true } },
        department: { select: { name: true } },
      },
      orderBy: [{ submittedAt: 'desc' }],
    });

    return rows.map((r) => LeaveMapper.toDomain(r));
  }

  async approveAndDebitIfCompensatory(
    entity: LeaveAbsenceRequestEntity,
  ): Promise<LeaveAbsenceRequestEntity> {
    return this.prisma.$transaction(async (tx) => {
      if (entity.classification === 'COMPENSATORIO_DISFRUTADO') {
        const balanceRow = await tx.compensatoryBalance.upsert({
          where: { employeeId: entity.employeeId },
          update: {},
          create: { employeeId: entity.employeeId },
        });
        const balanceEntity = CompensatoryMapper.toBalanceDomain(balanceRow);
        balanceEntity.applyDebit(entity.daysRequested);

        const versioned = await tx.compensatoryBalance.updateMany({
          where: { employeeId: entity.employeeId, version: balanceEntity.version },
          data: {
            totalEarned: balanceEntity.totalEarned,
            totalUsed: balanceEntity.totalUsed,
            totalExpired: balanceEntity.totalExpired,
            totalVoided: balanceEntity.totalVoided,
            availableBalance: balanceEntity.availableBalance,
            version: { increment: 1 },
          },
        });

        if (versioned.count === 0) {
          throw new ConflictDomainError(
            'Conflicto de concurrencia al descontar saldo compensatorio. Intente nuevamente.',
          );
        }

        // Descuento FIFO sobre días restantes de registros certificados
        let toConsume = entity.daysRequested;
        const activeRecords = await tx.compensatoryWorkRecord.findMany({
          where: {
            employeeId: entity.employeeId,
            status: CompensatoryRecordStatus.CERTIFIED,
            daysRemaining: { gt: 0 },
          },
          orderBy: { workDate: 'asc' },
        });

        for (const rec of activeRecords) {
          if (toConsume <= 1e-9) break;
          const remaining = Number(rec.daysRemaining);
          const deducted = Math.min(remaining, toConsume);
          await tx.compensatoryWorkRecord.update({
            where: { id: rec.id },
            data: { daysRemaining: roundDays(remaining - deducted) },
          });
          await tx.compensatoryConsumption.create({
            data: {
              employeeId: entity.employeeId,
              leaveRequestId: entity.id!,
              workRecordId: rec.id,
              amount: deducted,
            },
          });
          toConsume = roundDays(toConsume - deducted);
        }

        await tx.compensatoryLedgerEntry.create({
          data: {
            employeeId: entity.employeeId,
            entryType: LedgerEntryType.DEBIT_LEAVE_USAGE,
            amount: -entity.daysRequested,
            balanceAfter: balanceEntity.availableBalance,
            leaveRequestId: entity.id!,
            performedById: entity.reviewedById!,
            notes: `Disfrute compensatorio aprobado (${entity.startDate.toISOString().slice(0, 10)})`,
          },
        });
      }

      const updated = await tx.leaveAbsenceRequest.update({
        where: { id: entity.id! },
        data: {
          status: LeaveStatus.APPROVED,
          reviewedById: entity.reviewedById,
          reviewedAt: entity.reviewedAt,
          reviewComment: entity.reviewComment,
          responseMinutes: entity.responseMinutes,
        },
        include: {
          employee: { select: { firstName: true, lastName: true } },
          department: { select: { name: true } },
        },
      });

      return LeaveMapper.toDomain(updated);
    });
  }

  async updateReviewStatus(
    entity: LeaveAbsenceRequestEntity,
  ): Promise<LeaveAbsenceRequestEntity> {
    const updated = await this.prisma.leaveAbsenceRequest.update({
      where: { id: entity.id! },
      data: {
        status: entity.status as LeaveStatus,
        reviewedById: entity.reviewedById,
        reviewedAt: entity.reviewedAt,
        reviewComment: entity.reviewComment,
        responseMinutes: entity.responseMinutes,
      },
      include: {
        employee: { select: { firstName: true, lastName: true } },
        department: { select: { name: true } },
      },
    });
    return LeaveMapper.toDomain(updated);
  }

  async voidAndRefundIfCompensatory(
    entity: LeaveAbsenceRequestEntity,
    previousStatus: DomainLeaveStatus,
  ): Promise<LeaveAbsenceRequestEntity> {
    return this.prisma.$transaction(async (tx) => {
      if (
        previousStatus === 'APPROVED' &&
        entity.classification === 'COMPENSATORIO_DISFRUTADO'
      ) {
        const balanceRow = await tx.compensatoryBalance.findUnique({
          where: { employeeId: entity.employeeId },
        });
        if (!balanceRow) {
          throw new NotFoundDomainError('Saldo compensatorio no encontrado.');
        }

        const balanceEntity = CompensatoryMapper.toBalanceDomain(balanceRow);
        balanceEntity.reverseLeaveDebit(entity.daysRequested);

        const versioned = await tx.compensatoryBalance.updateMany({
          where: { employeeId: entity.employeeId, version: balanceEntity.version },
          data: {
            totalUsed: balanceEntity.totalUsed,
            availableBalance: balanceEntity.availableBalance,
            version: { increment: 1 },
          },
        });
        if (versioned.count === 0) {
          throw new ConflictDomainError(
            'Conflicto de concurrencia al reintegrar saldo compensatorio.',
          );
        }

        // Reintegrar con exactitud los días consumidos (FIFO) en los registros originales.
        const consumptions = await tx.compensatoryConsumption.findMany({
          where: { leaveRequestId: entity.id! },
        });

        for (const c of consumptions) {
          const rec = await tx.compensatoryWorkRecord.findUnique({
            where: { id: c.workRecordId },
          });
          if (rec && rec.status === CompensatoryRecordStatus.CERTIFIED) {
            await tx.compensatoryWorkRecord.update({
              where: { id: c.workRecordId },
              data: { daysRemaining: roundDays(Number(rec.daysRemaining) + Number(c.amount)) },
            });
          }
        }

        await tx.compensatoryConsumption.deleteMany({
          where: { leaveRequestId: entity.id! },
        });

        await tx.compensatoryLedgerEntry.create({
          data: {
            employeeId: entity.employeeId,
            entryType: LedgerEntryType.REVERSAL_VOID,
            amount: entity.daysRequested,
            balanceAfter: balanceEntity.availableBalance,
            leaveRequestId: entity.id!,
            performedById: entity.voidedById!,
            notes: `Reintegro por anulación de disfrute compensatorio: ${entity.voidReason}`,
          },
        });
      }

      const updated = await tx.leaveAbsenceRequest.update({
        where: { id: entity.id! },
        data: {
          status: LeaveStatus.VOIDED,
          voidedById: entity.voidedById,
          voidedAt: entity.voidedAt,
          voidReason: entity.voidReason,
        },
        include: {
          employee: { select: { firstName: true, lastName: true } },
          department: { select: { name: true } },
        },
      });

      return LeaveMapper.toDomain(updated);
    });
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
