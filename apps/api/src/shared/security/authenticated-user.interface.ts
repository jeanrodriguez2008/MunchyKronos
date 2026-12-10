import { UserRole } from './permissions.constants';

export interface AuthenticatedUser {
  userId: string;
  email: string;
  role: UserRole;
  effectivePermissions: string[];
  employeeId: string | null;
  departmentId: string | null;
  managedDepartmentIds: string[];
}

export function canAccessDepartment(user: AuthenticatedUser, departmentId: string): boolean {
  if (user.role === 'ADMIN') {
    return true;
  }
  if (user.role === 'AREA_MANAGER') {
    return user.managedDepartmentIds.includes(departmentId);
  }
  return user.departmentId === departmentId;
}
