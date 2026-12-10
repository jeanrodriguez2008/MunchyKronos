import { Inject, Injectable } from '@nestjs/common';
import {
  PASSWORD_HASHER_PORT,
  PasswordHasherPort,
} from '../../../auth/application/ports/password-hasher.port';
import {
  AUDIT_LOGGER_PORT,
  AuditLoggerPort,
} from '../../../shared/domain/audit-logger.port';
import {
  ForbiddenDomainError,
  NotFoundDomainError,
  ValidationDomainError,
} from '../../../shared/domain/domain.error';
import { UserStatus } from '../../../shared/domain/user-status';
import {
  AuthenticatedUser,
  canAccessDepartment,
} from '../../../shared/security/authenticated-user.interface';
import { UserRole } from '../../../shared/security/permissions.constants';
import {
  AuditLogFilter,
  CreateDepartmentInput,
  CreateEmployeeInput,
  CreatePositionInput,
  UpdateDepartmentInput,
  UpdateEmployeeInput,
  UpdatePositionInput,
  USERS_REPOSITORY_PORT,
  UsersRepositoryPort,
} from '../ports/users-repository.port';

@Injectable()
export class UsersService {
  constructor(
    @Inject(USERS_REPOSITORY_PORT)
    private readonly usersRepo: UsersRepositoryPort,
    @Inject(PASSWORD_HASHER_PORT)
    private readonly hasher: PasswordHasherPort,
    @Inject(AUDIT_LOGGER_PORT)
    private readonly auditLogger: AuditLoggerPort,
  ) {}

  // ==========================================
  // DEPARTAMENTOS
  // ==========================================

  async listDepartments(actor: AuthenticatedUser) {
    if (actor.role === 'ADMIN') {
      return this.usersRepo.listDepartments();
    }
    if (actor.role === 'AREA_MANAGER') {
      return this.usersRepo.listDepartments(actor.managedDepartmentIds);
    }
    if (actor.departmentId) {
      return this.usersRepo.listDepartments([actor.departmentId]);
    }
    return [];
  }

  async createDepartment(actor: AuthenticatedUser, input: CreateDepartmentInput) {
    const created = await this.usersRepo.createDepartment(input);
    await this.auditLogger.record({
      actorId: actor.userId,
      actorRole: actor.role,
      action: 'DEPARTMENT_CREATED',
      entityType: 'Department',
      entityId: created.id,
      departmentId: created.id,
      newState: { code: created.code, name: created.name },
    });
    return created;
  }

  async updateDepartment(
    actor: AuthenticatedUser,
    id: string,
    input: UpdateDepartmentInput,
  ) {
    const existing = await this.usersRepo.findDepartmentById(id);
    if (!existing) {
      throw new NotFoundDomainError('Departamento no encontrado.');
    }

    const updated = await this.usersRepo.updateDepartment(id, input);
    await this.auditLogger.record({
      actorId: actor.userId,
      actorRole: actor.role,
      action: 'DEPARTMENT_UPDATED',
      entityType: 'Department',
      entityId: id,
      departmentId: id,
      previousState: {
        name: existing.name,
        defaultDailyHours: existing.defaultDailyHours,
        highBalanceAlertThreshold: existing.highBalanceAlertThreshold,
        isActive: existing.isActive,
      },
      newState: {
        name: updated.name,
        defaultDailyHours: updated.defaultDailyHours,
        highBalanceAlertThreshold: updated.highBalanceAlertThreshold,
        isActive: updated.isActive,
      },
    });
    return updated;
  }

  async assignManager(actor: AuthenticatedUser, departmentId: string, userId: string) {
    const dept = await this.usersRepo.findDepartmentById(departmentId);
    if (!dept) {
      throw new NotFoundDomainError('Departamento no encontrado.');
    }
    const targetUser = await this.usersRepo.findUserById(userId);
    if (!targetUser) {
      throw new NotFoundDomainError('Usuario no encontrado.');
    }
    if (targetUser.role !== 'AREA_MANAGER' && targetUser.role !== 'ADMIN') {
      throw new ValidationDomainError(
        'Solo usuarios con rol AREA_MANAGER o ADMIN pueden gestionar departamentos.',
      );
    }

    await this.usersRepo.assignDepartmentManager(departmentId, userId);
    await this.auditLogger.record({
      actorId: actor.userId,
      actorRole: actor.role,
      action: 'DEPARTMENT_MANAGER_ASSIGNED',
      entityType: 'DepartmentManager',
      entityId: `${departmentId}:${userId}`,
      departmentId,
      newState: { departmentId, userId },
    });
  }

  async removeManager(actor: AuthenticatedUser, departmentId: string, userId: string) {
    await this.usersRepo.removeDepartmentManager(departmentId, userId);
    await this.auditLogger.record({
      actorId: actor.userId,
      actorRole: actor.role,
      action: 'DEPARTMENT_MANAGER_REMOVED',
      entityType: 'DepartmentManager',
      entityId: `${departmentId}:${userId}`,
      departmentId,
      previousState: { departmentId, userId },
    });
  }

  // ==========================================
  // CARGOS
  // ==========================================

  listPositions() {
    return this.usersRepo.listPositions();
  }

  createPosition(input: CreatePositionInput) {
    return this.usersRepo.createPosition(input);
  }

  updatePosition(id: string, input: UpdatePositionInput) {
    return this.usersRepo.updatePosition(id, input);
  }

  // ==========================================
  // TRABAJADORES
  // ==========================================

  async listEmployees(
    actor: AuthenticatedUser,
    query: { departmentId?: string; onlyActive?: boolean },
  ) {
    if (actor.role === 'ADMIN') {
      return this.usersRepo.listEmployees({
        departmentId: query.departmentId,
        onlyActive: query.onlyActive,
      });
    }

    if (actor.role === 'AREA_MANAGER') {
      if (query.departmentId && !actor.managedDepartmentIds.includes(query.departmentId)) {
        throw new ForbiddenDomainError('No tiene alcance sobre el departamento solicitado.');
      }
      return this.usersRepo.listEmployees({
        departmentIds: query.departmentId
          ? [query.departmentId]
          : actor.managedDepartmentIds,
        onlyActive: query.onlyActive,
      });
    }

    if (!actor.employeeId) {
      return [];
    }
    const self = await this.usersRepo.findEmployeeById(actor.employeeId);
    return self ? [self] : [];
  }

  async getEmployeeById(actor: AuthenticatedUser, id: string) {
    const employee = await this.usersRepo.findEmployeeById(id);
    if (!employee) {
      throw new NotFoundDomainError('Trabajador no encontrado.');
    }

    if (actor.role === 'EMPLOYEE' && actor.employeeId !== employee.id) {
      throw new ForbiddenDomainError('Solo puede consultar su propia ficha.');
    }
    if (actor.role === 'AREA_MANAGER' && !canAccessDepartment(actor, employee.departmentId)) {
      throw new ForbiddenDomainError('Trabajador fuera de su(s) departamento(s).');
    }

    return employee;
  }

  async createEmployee(actor: AuthenticatedUser, input: CreateEmployeeInput) {
    const created = await this.usersRepo.createEmployee(input);
    await this.auditLogger.record({
      actorId: actor.userId,
      actorRole: actor.role,
      action: 'EMPLOYEE_CREATED',
      entityType: 'Employee',
      entityId: created.id,
      departmentId: created.departmentId,
      newState: {
        employeeCode: created.employeeCode,
        nationalId: created.nationalId,
        departmentId: created.departmentId,
      },
    });
    return created;
  }

  async updateEmployee(
    actor: AuthenticatedUser,
    id: string,
    input: UpdateEmployeeInput,
  ) {
    const existing = await this.usersRepo.findEmployeeById(id);
    if (!existing) {
      throw new NotFoundDomainError('Trabajador no encontrado.');
    }

    const updated = await this.usersRepo.updateEmployee(id, input);
    await this.auditLogger.record({
      actorId: actor.userId,
      actorRole: actor.role,
      action: 'EMPLOYEE_UPDATED',
      entityType: 'Employee',
      entityId: id,
      departmentId: updated.departmentId,
      previousState: {
        departmentId: existing.departmentId,
        positionId: existing.positionId,
        isActive: existing.isActive,
      },
      newState: {
        departmentId: updated.departmentId,
        positionId: updated.positionId,
        isActive: updated.isActive,
      },
    });
    return updated;
  }

  // ==========================================
  // USUARIOS Y RBAC
  // ==========================================

  listUsers() {
    return this.usersRepo.listUsers();
  }

  async createUser(
    actor: AuthenticatedUser,
    input: {
      email: string;
      password: string;
      role: UserRole;
      grantedPermissions?: string[];
      revokedPermissions?: string[];
      employeeId?: string | null;
      managedDepartmentIds?: string[];
    },
  ) {
    const passwordHash = await this.hasher.hash(input.password);
    const created = await this.usersRepo.createUser({
      email: input.email.trim().toLowerCase(),
      passwordHash,
      role: input.role,
      grantedPermissions: input.grantedPermissions,
      revokedPermissions: input.revokedPermissions,
      employeeId: input.employeeId,
      managedDepartmentIds: input.managedDepartmentIds,
    });

    await this.auditLogger.record({
      actorId: actor.userId,
      actorRole: actor.role,
      action: 'USER_CREATED',
      entityType: 'User',
      entityId: created.id,
      newState: {
        email: created.email,
        role: created.role,
        grantedPermissions: created.grantedPermissions,
        revokedPermissions: created.revokedPermissions,
      },
    });

    return created;
  }

  async updateUser(
    actor: AuthenticatedUser,
    id: string,
    input: {
      role?: UserRole;
      grantedPermissions?: string[];
      revokedPermissions?: string[];
      status?: UserStatus;
      employeeId?: string | null;
      managedDepartmentIds?: string[];
      reason?: string;
    },
  ) {
    const existing = await this.usersRepo.findUserById(id);
    if (!existing) {
      throw new NotFoundDomainError('Usuario no encontrado.');
    }
    if (actor.userId === id && input.status === 'BLOCKED') {
      throw new ValidationDomainError('No puede bloquear su propio usuario administrador.');
    }

    const updated = await this.usersRepo.updateUser(id, input);
    await this.auditLogger.record({
      actorId: actor.userId,
      actorRole: actor.role,
      action: 'USER_ROLE_OR_ACCESS_UPDATED',
      entityType: 'User',
      entityId: id,
      reason: input.reason ?? null,
      previousState: {
        role: existing.role,
        status: existing.status,
        grantedPermissions: existing.grantedPermissions,
        revokedPermissions: existing.revokedPermissions,
        managedDepartmentIds: existing.managedDepartmentIds,
      },
      newState: {
        role: updated.role,
        status: updated.status,
        grantedPermissions: updated.grantedPermissions,
        revokedPermissions: updated.revokedPermissions,
        managedDepartmentIds: updated.managedDepartmentIds,
      },
    });

    return updated;
  }

  async setUserStatus(
    actor: AuthenticatedUser,
    id: string,
    status: UserStatus,
    reason?: string,
  ) {
    const existing = await this.usersRepo.findUserById(id);
    if (!existing) {
      throw new NotFoundDomainError('Usuario no encontrado.');
    }
    if (actor.userId === id && status === 'BLOCKED') {
      throw new ValidationDomainError('No puede bloquear su propia cuenta de administrador.');
    }

    const updated = await this.usersRepo.updateUserStatus(id, status);
    await this.auditLogger.record({
      actorId: actor.userId,
      actorRole: actor.role,
      action: 'USER_STATUS_UPDATED',
      entityType: 'User',
      entityId: id,
      reason: reason ?? null,
      previousState: { status: existing.status },
      newState: { status: updated.status },
    });

    return updated;
  }

  async resetUserPassword(actor: AuthenticatedUser, id: string, newPassword: string) {
    const existing = await this.usersRepo.findUserById(id);
    if (!existing) {
      throw new NotFoundDomainError('Usuario no encontrado.');
    }

    const passwordHash = await this.hasher.hash(newPassword);
    await this.usersRepo.updateUserPassword(id, passwordHash);

    await this.auditLogger.record({
      actorId: actor.userId,
      actorRole: actor.role,
      action: 'USER_PASSWORD_RESET',
      entityType: 'User',
      entityId: id,
      reason: 'Restablecimiento de contraseña por el webmaster.',
    });

    return { message: 'Contraseña restablecida correctamente.' };
  }

  async deleteUser(actor: AuthenticatedUser, id: string) {
    const existing = await this.usersRepo.findUserById(id);
    if (!existing) {
      throw new NotFoundDomainError('Usuario no encontrado.');
    }
    if (actor.userId === id) {
      throw new ValidationDomainError('No puede eliminar su propia cuenta.');
    }

    await this.usersRepo.deleteUser(id);
    await this.auditLogger.record({
      actorId: actor.userId,
      actorRole: actor.role,
      action: 'USER_DELETED',
      entityType: 'User',
      entityId: id,
      previousState: { email: existing.email, role: existing.role },
    });

    return { message: 'Usuario eliminado correctamente.' };
  }

  // ==========================================
  // BITÁCORA DE AUDITORÍA
  // ==========================================

  listAuditLogs(filter: AuditLogFilter) {
    return this.usersRepo.listAuditLogs(filter);
  }
}
