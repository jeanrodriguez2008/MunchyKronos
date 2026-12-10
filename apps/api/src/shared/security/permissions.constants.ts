export const USER_ROLES = ['ADMIN', 'AREA_MANAGER', 'EMPLOYEE'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const PERMISSIONS = {
  USER_MANAGE: 'user:manage',
  DEPARTMENT_MANAGE: 'department:manage',
  POSITION_MANAGE: 'position:manage',
  EMPLOYEE_MANAGE: 'employee:manage',
  EMPLOYEE_READ_ALL: 'employee:read_all',
  EMPLOYEE_READ_DEPARTMENT: 'employee:read_department',

  COMPENSATORY_CERTIFY: 'compensatory:certify',
  COMPENSATORY_VOID: 'compensatory:void',
  COMPENSATORY_ADJUST: 'compensatory:adjust',
  COMPENSATORY_POLICY_MANAGE: 'compensatory:policy_manage',
  COMPENSATORY_READ_ALL: 'compensatory:read_all',
  COMPENSATORY_READ_DEPARTMENT: 'compensatory:read_department',
  COMPENSATORY_READ_OWN: 'compensatory:read_own',

  LEAVE_REQUEST_OWN: 'leave:request_own',
  LEAVE_REVIEW_DEPARTMENT: 'leave:review_department',
  LEAVE_REVIEW_ALL: 'leave:review_all',
  LEAVE_UNPLANNED_REGISTER: 'leave:unplanned_register',
  LEAVE_VOID: 'leave:void',
  LEAVE_READ_ALL: 'leave:read_all',
  LEAVE_READ_DEPARTMENT: 'leave:read_department',
  LEAVE_READ_OWN: 'leave:read_own',

  DASHBOARD_VIEW_ALL: 'dashboard:view_all',
  DASHBOARD_VIEW_DEPARTMENT: 'dashboard:view_department',
  PAYROLL_EXPORT: 'payroll:export',
  AUDIT_READ: 'audit:read',
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export const ROLE_DEFAULT_PERMISSIONS: Record<UserRole, readonly Permission[]> = {
  ADMIN: Object.values(PERMISSIONS),
  AREA_MANAGER: [
    PERMISSIONS.EMPLOYEE_READ_DEPARTMENT,
    PERMISSIONS.COMPENSATORY_CERTIFY,
    PERMISSIONS.COMPENSATORY_READ_DEPARTMENT,
    PERMISSIONS.COMPENSATORY_READ_OWN,
    PERMISSIONS.LEAVE_REQUEST_OWN,
    PERMISSIONS.LEAVE_REVIEW_DEPARTMENT,
    PERMISSIONS.LEAVE_UNPLANNED_REGISTER,
    PERMISSIONS.LEAVE_READ_DEPARTMENT,
    PERMISSIONS.LEAVE_READ_OWN,
    PERMISSIONS.DASHBOARD_VIEW_DEPARTMENT,
  ],
  EMPLOYEE: [
    PERMISSIONS.COMPENSATORY_READ_OWN,
    PERMISSIONS.LEAVE_REQUEST_OWN,
    PERMISSIONS.LEAVE_READ_OWN,
  ],
};

/**
 * Calcula los permisos efectivos aplicando concesiones y revocaciones granulares sobre el rol base.
 */
export function resolveEffectivePermissions(
  role: UserRole,
  granted: readonly string[] = [],
  revoked: readonly string[] = [],
): string[] {
  const effective = new Set<string>(ROLE_DEFAULT_PERMISSIONS[role] ?? []);
  for (const perm of granted) {
    effective.add(perm);
  }
  for (const perm of revoked) {
    effective.delete(perm);
  }
  return Array.from(effective);
}
