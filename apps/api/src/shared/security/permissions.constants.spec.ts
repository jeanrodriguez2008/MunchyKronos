import {
  PERMISSIONS,
  resolveEffectivePermissions,
} from './permissions.constants';

describe('RBAC Granular Permissions Resolution', () => {
  it('asigna todos los permisos al rol ADMIN por defecto', () => {
    const perms = resolveEffectivePermissions('ADMIN');
    expect(perms).toContain(PERMISSIONS.USER_MANAGE);
    expect(perms).toContain(PERMISSIONS.PAYROLL_EXPORT);
    expect(perms).toContain(PERMISSIONS.COMPENSATORY_VOID);
  });

  it('limita el alcance de EMPLOYEE a la consulta de sus compensatorios', () => {
    const perms = resolveEffectivePermissions('EMPLOYEE');
    expect(perms).toContain(PERMISSIONS.COMPENSATORY_READ_OWN);
    expect(perms).not.toContain(PERMISSIONS.LEAVE_REQUEST_OWN);
    expect(perms).not.toContain(PERMISSIONS.LEAVE_READ_OWN);
    expect(perms).not.toContain(PERMISSIONS.LEAVE_REVIEW_DEPARTMENT);
    expect(perms).not.toContain(PERMISSIONS.COMPENSATORY_CERTIFY);
  });

  it('aplica concesiones y revocaciones granulares sobre AREA_MANAGER', () => {
    const perms = resolveEffectivePermissions(
      'AREA_MANAGER',
      [PERMISSIONS.PAYROLL_EXPORT],
      [PERMISSIONS.LEAVE_UNPLANNED_REGISTER],
    );

    expect(perms).toContain(PERMISSIONS.PAYROLL_EXPORT);
    expect(perms).not.toContain(PERMISSIONS.LEAVE_UNPLANNED_REGISTER);
    expect(perms).toContain(PERMISSIONS.COMPENSATORY_CERTIFY);
  });
});
