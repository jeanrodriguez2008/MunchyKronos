import { EmploymentType } from '../../shared/domain/employment-type';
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
  employmentType: EmploymentType;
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
