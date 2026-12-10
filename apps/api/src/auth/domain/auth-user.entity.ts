import { UserStatus } from '../../shared/domain/user-status';
import { UserRole } from '../../shared/security/permissions.constants';

export interface AuthAccount {
  id: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  grantedPermissions: string[];
  revokedPermissions: string[];
  status: UserStatus;
  refreshTokenHash: string | null;
  securityAnswerHash: string | null;
  employee: {
    id: string;
    employeeCode: string;
    firstName: string;
    lastName: string;
    departmentId: string;
    departmentName: string;
    availableBalance: number;
  } | null;
  managedDepartmentIds: string[];
}

export interface JwtTokenPayload {
  sub: string;
  email: string;
  role: UserRole;
}
