import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthenticatedUser } from '../authenticated-user.interface';
import { PERMISSIONS } from '../permissions.constants';
import { PermissionsGuard } from './permissions.guard';
import { RolesGuard } from './roles.guard';

function createMockContext(user?: AuthenticatedUser): ExecutionContext {
  return {
    getHandler: () => () => undefined,
    getClass: () => class Dummy {},
    switchToHttp: () => ({
      getRequest: () => ({ user }),
    }),
  } as unknown as ExecutionContext;
}

describe('RolesGuard & PermissionsGuard', () => {
  const baseEmployee: AuthenticatedUser = {
    userId: 'u1',
    email: 'emp@munchy.com.ve',
    role: 'EMPLOYEE',
    effectivePermissions: [PERMISSIONS.LEAVE_REQUEST_OWN, PERMISSIONS.COMPENSATORY_READ_OWN],
    employeeId: 'e1',
    departmentId: 'd1',
    managedDepartmentIds: [],
  };

  it('permite acceso cuando el rol coincide con @Roles', () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(['AREA_MANAGER', 'ADMIN']),
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);

    expect(
      guard.canActivate(
        createMockContext({ ...baseEmployee, role: 'AREA_MANAGER', managedDepartmentIds: ['d1'] }),
      ),
    ).toBe(true);
  });

  it('rechaza acceso cuando el rol no está autorizado', () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(['ADMIN']),
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);

    expect(() => guard.canActivate(createMockContext(baseEmployee))).toThrow(
      ForbiddenException,
    );
  });

  it('valida permisos granulares requeridos en PermissionsGuard', () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue([PERMISSIONS.COMPENSATORY_VOID]),
    } as unknown as Reflector;
    const guard = new PermissionsGuard(reflector);

    expect(() => guard.canActivate(createMockContext(baseEmployee))).toThrow(
      ForbiddenException,
    );

    expect(
      guard.canActivate(
        createMockContext({
          ...baseEmployee,
          effectivePermissions: [PERMISSIONS.COMPENSATORY_VOID],
        }),
      ),
    ).toBe(true);
  });
});
