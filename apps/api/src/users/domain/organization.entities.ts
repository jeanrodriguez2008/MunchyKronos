import { UserStatus } from '../../shared/domain/user-status';
import { UserRole } from '../../shared/security/permissions.constants';

export interface DepartmentEntity {
  id: string;
  code: string;
  name: string;
  description: string | null;
  defaultDailyHours: number;
  highBalanceAlertThreshold: number;
  isActive: boolean;
  managers: Array<{ userId: string; email: string }>;
  createdAt: Date;
  updatedAt: Date;
}

export interface PositionEntity {
  id: string;
  code: string;
  name: string;
  departmentId: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface EmployeeEntity {
  id: string;
  employeeCode: string;
  nationalId: string;
  firstName: string;
  lastName: string;
  hireDate: Date;
  dailyScheduledHours: number;
  weeklyScheduledDays: number;
  departmentId: string;
  departmentName: string;
  positionId: string;
  positionName: string;
  userId: string | null;
  availableCompensatoryBalance: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserEntity {
  id: string;
  email: string;
  role: UserRole;
  grantedPermissions: string[];
  revokedPermissions: string[];
  effectivePermissions: string[];
  status: UserStatus;
  lastLoginAt: Date | null;
  employeeId: string | null;
  managedDepartmentIds: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface AuditLogRecord {
  id: string;
  actorId: string;
  actorEmail: string;
  actorRole: UserRole;
  action: string;
  entityType: string;
  entityId: string;
  departmentId: string | null;
  reason: string | null;
  previousState: Record<string, unknown> | null;
  newState: Record<string, unknown> | null;
  createdAt: Date;
}
