import {
  ConflictDomainError,
  InsufficientBalanceError,
  ValidationDomainError,
} from '../../../shared/domain/domain.error';
import {
  CompensatoryRecordStatus,
  LedgerEntryType,
  ShiftDuration,
  WeekendDayType,
} from '../value-objects/compensatory.vo';

export class CompensatoryBalanceEntity {
  constructor(
    public readonly employeeId: string,
    public totalEarned: number,
    public totalUsed: number,
    public totalExpired: number,
    public totalVoided: number,
    public availableBalance: number,
    public version: number,
    public updatedAt: Date,
  ) {}

  canDebit(daysRequested: number): boolean {
    return this.availableBalance + 1e-9 >= daysRequested;
  }

  applyCredit(days: number): void {
    if (days <= 0) {
      throw new ValidationDomainError('El crédito de días compensatorios debe ser positivo.');
    }
    this.totalEarned = roundDays(this.totalEarned + days);
    this.availableBalance = roundDays(this.availableBalance + days);
  }

  applyDebit(days: number): void {
    if (days <= 0) {
      throw new ValidationDomainError('El débito de días compensatorios debe ser positivo.');
    }
    if (!this.canDebit(days)) {
      throw new InsufficientBalanceError(this.availableBalance, days);
    }
    this.totalUsed = roundDays(this.totalUsed + days);
    this.availableBalance = roundDays(this.availableBalance - days);
  }

  reverseVoidCredit(days: number): void {
    if (days <= 0) {
      throw new ValidationDomainError('Los días a anular deben ser positivos.');
    }
    if (!this.canDebit(days)) {
      throw new ConflictDomainError(
        'No se puede anular este registro porque el saldo ya fue consumido parcial o totalmente.',
      );
    }
    this.totalVoided = roundDays(this.totalVoided + days);
    this.availableBalance = roundDays(this.availableBalance - days);
  }

  reverseLeaveDebit(days: number): void {
    if (days <= 0) {
      throw new ValidationDomainError('Los días a reintegrar deben ser positivos.');
    }
    this.totalUsed = roundDays(Math.max(0, this.totalUsed - days));
    this.availableBalance = roundDays(this.availableBalance + days);
  }

  applyAdminAdjustment(deltaDays: number): void {
    if (deltaDays === 0) {
      throw new ValidationDomainError('El ajuste administrativo no puede ser 0.');
    }
    const nextBalance = roundDays(this.availableBalance + deltaDays);
    if (nextBalance < 0) {
      throw new InsufficientBalanceError(this.availableBalance, Math.abs(deltaDays));
    }
    if (deltaDays > 0) {
      this.totalEarned = roundDays(this.totalEarned + deltaDays);
    } else {
      this.totalUsed = roundDays(this.totalUsed + Math.abs(deltaDays));
    }
    this.availableBalance = nextBalance;
  }
}

export class CompensatoryWorkRecordEntity {
  constructor(
    public readonly id: string | null,
    public readonly employeeId: string,
    public readonly departmentId: string,
    public readonly workDate: Date,
    public readonly dayType: WeekendDayType,
    public readonly shiftDuration: ShiftDuration,
    public readonly daysGenerated: number,
    public daysRemaining: number,
    public readonly hoursWorked: number | null,
    public readonly justification: string,
    public status: CompensatoryRecordStatus,
    public readonly registeredLate: boolean,
    public readonly expiresAt: Date | null,
    public readonly certifiedById: string,
    public readonly certifiedAt: Date,
    public voidedById: string | null = null,
    public voidedAt: Date | null = null,
    public voidReason: string | null = null,
    public employeeName?: string,
    public departmentName?: string,
  ) {}

  markAsVoided(actorId: string, reason: string): void {
    if (this.status === 'VOIDED') {
      throw new ConflictDomainError('El registro compensatorio ya se encuentra anulado.');
    }
    if (!reason || reason.trim().length < 5) {
      throw new ValidationDomainError(
        'Debe indicar un motivo detallado (mínimo 5 caracteres) para anular un compensatorio.',
      );
    }
    if (this.daysRemaining + 1e-9 < this.daysGenerated) {
      throw new ConflictDomainError(
        'No es posible anular un día compensatorio que ya fue disfrutado o consumido.',
      );
    }
    this.status = 'VOIDED';
    this.daysRemaining = 0;
    this.voidedById = actorId;
    this.voidedAt = new Date();
    this.voidReason = reason.trim();
  }
}

export interface CompensatoryLedgerRecord {
  id: string;
  employeeId: string;
  entryType: LedgerEntryType;
  amount: number;
  balanceAfter: number;
  workRecordId: string | null;
  leaveRequestId: string | null;
  performedById: string;
  notes: string;
  createdAt: Date;
}

export interface CompensatoryPolicyEntity {
  id: string;
  departmentId: string | null;
  departmentName?: string | null;
  expiryDays: number | null;
  allowHalfDay: boolean;
  maxCarryOverDays: number | null;
}

export interface BlockedDateEntity {
  id: string;
  departmentId: string | null;
  departmentName?: string | null;
  startDate: Date;
  endDate: Date;
  reason: string;
  createdById: string;
  createdAt: Date;
}

export interface HolidayEntity {
  id: string;
  date: Date;
  name: string;
  isActive: boolean;
}

export function roundDays(value: number): number {
  return Math.round(value * 100) / 100;
}
