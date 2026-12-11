import { LeaveAbsenceRequestEntity } from '../../domain/entities/leave-request.entity';
import {
  LeaveClassification,
  LeaveStatus,
} from '../../domain/value-objects/leave.vo';

export const LEAVE_REPOSITORY_PORT = Symbol('LEAVE_REPOSITORY_PORT');

export interface LeaveEmployeeContext {
  id: string;
  departmentId: string;
  dailyScheduledHours: number;
  isActive: boolean;
  availableCompensatoryBalance: number;
}

export interface LeaveFilter {
  departmentIds?: string[];
  departmentId?: string;
  employeeId?: string;
  locationId?: string;
  status?: LeaveStatus;
  classification?: LeaveClassification;
  from?: Date;
  to?: Date;
}

export interface LeaveRepositoryPort {
  getEmployeeContext(employeeId: string): Promise<LeaveEmployeeContext | null>;
  getEnjoyableCompensatoryBalance(employeeId: string): Promise<number>;
  getActiveHolidayIsoDates(from: Date, to: Date): Promise<Set<string>>;
  findBlockedDateReason(
    departmentId: string,
    startDate: Date,
    endDate: Date,
  ): Promise<string | null>;
  hasOverlappingActiveLeave(
    employeeId: string,
    startDate: Date,
    endDate: Date,
  ): Promise<boolean>;

  create(entity: LeaveAbsenceRequestEntity): Promise<LeaveAbsenceRequestEntity>;
  findById(id: string): Promise<LeaveAbsenceRequestEntity | null>;
  list(filter: LeaveFilter): Promise<LeaveAbsenceRequestEntity[]>;

  approveAndDebitIfCompensatory(
    entity: LeaveAbsenceRequestEntity,
  ): Promise<LeaveAbsenceRequestEntity>;
  updateReviewStatus(entity: LeaveAbsenceRequestEntity): Promise<LeaveAbsenceRequestEntity>;
  voidAndRefundIfCompensatory(
    entity: LeaveAbsenceRequestEntity,
    previousStatus: LeaveStatus,
  ): Promise<LeaveAbsenceRequestEntity>;
}
