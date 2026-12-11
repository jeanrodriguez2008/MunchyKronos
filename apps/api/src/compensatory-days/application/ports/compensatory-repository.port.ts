import {
  BlockedDateEntity,
  CompensatoryBalanceEntity,
  CompensatoryLedgerRecord,
  CompensatoryPolicyEntity,
  CompensatoryWorkRecordEntity,
  HolidayEntity,
} from '../../domain/entities/compensatory.entity';
import { CompensatoryRecordStatus } from '../../domain/value-objects/compensatory.vo';

export const COMPENSATORY_REPOSITORY_PORT = Symbol('COMPENSATORY_REPOSITORY_PORT');

export interface WorkRecordFilter {
  departmentIds?: string[];
  departmentId?: string;
  employeeId?: string;
  locationId?: string;
  status?: CompensatoryRecordStatus;
  from?: Date;
  to?: Date;
}

export interface DepartmentCompensatoryWorker {
  employeeId: string;
  employeeCode: string;
  fullName: string;
  totalEarned: number;
  totalUsed: number;
  availableBalance: number;
  hasOverdue: boolean;
}

export interface DepartmentCompensatorySummary {
  totalGenerated: number;
  totalUsed: number;
  totalAvailable: number;
  pendingEnjoymentCount: number;
  overdueCount: number;
  workers: DepartmentCompensatoryWorker[];
}

export interface CompensatoryRepositoryPort {
  getEmployeeContext(employeeId: string): Promise<{
    id: string;
    departmentId: string;
    isActive: boolean;
  } | null>;

  getDepartmentCompensatorySummary(
    departmentIds: string[],
    locationId?: string,
    workersLimit?: number,
  ): Promise<DepartmentCompensatorySummary>;

  getDepartmentCompensatoryCounts(
    departmentIds: string[],
    locationId?: string,
  ): Promise<{ pendingEnjoymentCount: number; overdueCount: number }>;

  isOfficialHoliday(date: Date): Promise<boolean>;

  getEffectivePolicy(departmentId: string): Promise<CompensatoryPolicyEntity | null>;
  listPolicies(): Promise<CompensatoryPolicyEntity[]>;
  upsertPolicy(input: {
    departmentId: string | null;
    expiryDays: number | null;
    allowHalfDay: boolean;
    maxCarryOverDays: number | null;
  }): Promise<CompensatoryPolicyEntity>;

  certifyWorkRecordAndCreditBalance(
    record: CompensatoryWorkRecordEntity,
    performedById: string,
  ): Promise<{ record: CompensatoryWorkRecordEntity; balance: CompensatoryBalanceEntity }>;

  findWorkRecordById(id: string): Promise<CompensatoryWorkRecordEntity | null>;
  listWorkRecords(filter: WorkRecordFilter): Promise<CompensatoryWorkRecordEntity[]>;

  voidWorkRecordAndReverseBalance(
    record: CompensatoryWorkRecordEntity,
    performedById: string,
  ): Promise<CompensatoryWorkRecordEntity>;

  adjustBalanceManually(input: {
    employeeId: string;
    deltaDays: number;
    reason: string;
    performedById: string;
  }): Promise<CompensatoryBalanceEntity>;

  getBalanceWithLedger(employeeId: string): Promise<{
    balance: CompensatoryBalanceEntity;
    ledger: CompensatoryLedgerRecord[];
  }>;

  listBlockedDates(departmentId?: string): Promise<BlockedDateEntity[]>;
  findBlockedDateById(id: string): Promise<BlockedDateEntity | null>;
  createBlockedDate(input: {
    departmentId: string | null;
    startDate: Date;
    endDate: Date;
    reason: string;
    createdById: string;
  }): Promise<BlockedDateEntity>;
  deleteBlockedDate(id: string): Promise<void>;
  hasBlockedDateCollision(
    departmentId: string,
    startDate: Date,
    endDate: Date,
  ): Promise<BlockedDateEntity | null>;

  listHolidays(): Promise<HolidayEntity[]>;
  createHoliday(date: Date, name: string): Promise<HolidayEntity>;
  deleteHoliday(id: string): Promise<void>;
}
