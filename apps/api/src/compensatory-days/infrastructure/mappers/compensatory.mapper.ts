import {
  CompensatoryBalance,
  CompensatoryLedgerEntry,
  CompensatoryWorkRecord,
} from '@prisma/client';
import {
  CompensatoryBalanceEntity,
  CompensatoryLedgerRecord,
  CompensatoryWorkRecordEntity,
} from '../../domain/entities/compensatory.entity';
import {
  CompensatoryRecordStatus,
  LedgerEntryType,
  ShiftDuration,
  WeekendDayType,
} from '../../domain/value-objects/compensatory.vo';

export class CompensatoryMapper {
  static toBalanceDomain(row: CompensatoryBalance): CompensatoryBalanceEntity {
    return new CompensatoryBalanceEntity(
      row.employeeId,
      Number(row.totalEarned),
      Number(row.totalUsed),
      Number(row.totalExpired),
      Number(row.totalVoided),
      Number(row.availableBalance),
      row.version,
      row.updatedAt,
    );
  }

  static toWorkRecordDomain(
    row: CompensatoryWorkRecord & {
      employee?: { firstName: string; lastName: string };
      department?: { name: string };
    },
  ): CompensatoryWorkRecordEntity {
    return new CompensatoryWorkRecordEntity(
      row.id,
      row.employeeId,
      row.departmentId,
      row.workDate,
      row.dayType as WeekendDayType,
      row.shiftDuration as ShiftDuration,
      Number(row.daysGenerated),
      Number(row.daysRemaining),
      row.hoursWorked !== null ? Number(row.hoursWorked) : null,
      row.justification,
      row.status as CompensatoryRecordStatus,
      row.registeredLate,
      row.expiresAt,
      row.certifiedById,
      row.certifiedAt,
      row.voidedById,
      row.voidedAt,
      row.voidReason,
      row.employee ? `${row.employee.firstName} ${row.employee.lastName}` : undefined,
      row.department?.name,
    );
  }

  static toLedgerDomain(row: CompensatoryLedgerEntry): CompensatoryLedgerRecord {
    return {
      id: row.id,
      employeeId: row.employeeId,
      entryType: row.entryType as LedgerEntryType,
      amount: Number(row.amount),
      balanceAfter: Number(row.balanceAfter),
      workRecordId: row.workRecordId,
      leaveRequestId: row.leaveRequestId,
      performedById: row.performedById,
      notes: row.notes,
      createdAt: row.createdAt,
    };
  }
}
