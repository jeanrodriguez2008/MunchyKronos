import { Inject, Injectable } from '@nestjs/common';
import {
  PASSWORD_HASHER_PORT,
  PasswordHasherPort,
} from '../../../auth/application/ports/password-hasher.port';
import {
  ConflictDomainError,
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
  BulkEmployeeImportInput,
  CreateDepartmentInput,
  CreateEmployeeInput,
  CreateLocationInput,
  CreatePositionInput,
  EmployeeOptionEntity,
  UpdateDepartmentInput,
  UpdateEmployeeInput,
  UpdatePositionInput,
  USERS_REPOSITORY_PORT,
  UsersRepositoryPort,
} from '../ports/users-repository.port';

@Injectable()
export class UsersService {
  /** Caché corta de las opciones de trabajadores por alcance. */
  private readonly optionsCache = new Map<
    string,
    { value: EmployeeOptionEntity[]; expires: number }
  >();
  private static readonly OPTIONS_TTL_MS = 30_000;

  constructor(
    @Inject(USERS_REPOSITORY_PORT)
    private readonly usersRepo: UsersRepositoryPort,
    @Inject(PASSWORD_HASHER_PORT)
    private readonly hasher: PasswordHasherPort,
    ) {}

  private invalidateOptionsCache() {
    this.optionsCache.clear();
  }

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
    
  }

  async removeManager(actor: AuthenticatedUser, departmentId: string, userId: string) {
    await this.usersRepo.removeDepartmentManager(departmentId, userId);
    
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
  // UBICACIONES / SEDES
  // ==========================================

  listLocations() {
    return this.usersRepo.listLocations();
  }

  createLocation(input: CreateLocationInput) {
    return this.usersRepo.createLocation(input);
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

  async listEmployeeOptions(
    actor: AuthenticatedUser,
    query: { departmentId?: string; onlyActive?: boolean },
  ) {
    const scope =
      actor.role === 'AREA_MANAGER'
        ? [...actor.managedDepartmentIds].sort().join(',')
        : actor.role === 'ADMIN'
          ? (query.departmentId ?? '*')
          : (actor.employeeId ?? '*');
    const key = [
      actor.role,
      scope,
      query.onlyActive === undefined ? '' : String(query.onlyActive),
    ].join('|');

    const now = Date.now();
    const hit = this.optionsCache.get(key);
    if (hit && hit.expires > now) return hit.value;

    let value: EmployeeOptionEntity[];
    // Consulta liviana: solo las columnas que usan los selectores.
    if (actor.role === 'ADMIN') {
      value = await this.usersRepo.listEmployeeOptions({
        departmentId: query.departmentId,
        onlyActive: query.onlyActive,
      });
    } else if (actor.role === 'AREA_MANAGER') {
      if (query.departmentId && !actor.managedDepartmentIds.includes(query.departmentId)) {
        throw new ForbiddenDomainError('No tiene alcance sobre el departamento solicitado.');
      }
      value = await this.usersRepo.listEmployeeOptions({
        departmentIds: query.departmentId
          ? [query.departmentId]
          : actor.managedDepartmentIds,
        onlyActive: query.onlyActive,
      });
    } else if (!actor.employeeId) {
      value = [];
    } else {
      const self = await this.usersRepo.findEmployeeById(actor.employeeId);
      value = self
        ? [
            {
              id: self.id,
              employeeCode: self.employeeCode,
              firstName: self.firstName,
              lastName: self.lastName,
              departmentId: self.departmentId,
              departmentName: self.departmentName,
            },
          ]
        : [];
    }

    if (this.optionsCache.size > 50) this.optionsCache.clear();
    this.optionsCache.set(key, { value, expires: now + UsersService.OPTIONS_TTL_MS });
    return value;
  }

  async listEmployeesPage(
    actor: AuthenticatedUser,
    query: { page?: number; pageSize?: number; onlyActive?: boolean },
  ) {
    if (actor.role !== 'ADMIN') {
      throw new ForbiddenDomainError('Solo administradores pueden paginar trabajadores.');
    }
    const requestedPage = Number.isFinite(query.page) ? (query.page as number) : 1;
    const requestedSize = Number.isFinite(query.pageSize) ? (query.pageSize as number) : 20;
    const page = Math.max(1, Math.trunc(requestedPage));
    const pageSize = Math.min(100, Math.max(1, Math.trunc(requestedSize)));
    return this.usersRepo.listEmployeesPage({
      page,
      pageSize,
      onlyActive: query.onlyActive,
    });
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
    this.invalidateOptionsCache();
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
    this.invalidateOptionsCache();
    return updated;
  }

  async deleteEmployee(actor: AuthenticatedUser, id: string) {
    const existing = await this.usersRepo.findEmployeeById(id);
    if (!existing) {
      throw new NotFoundDomainError('Trabajador no encontrado.');
    }

    try {
      await this.usersRepo.deleteEmployee(id);
    } catch {
      throw new ConflictDomainError(
        'No se puede eliminar el trabajador porque tiene registros asociados (compensatorios, permisos, etc.).',
      );
    }
    this.invalidateOptionsCache();
    return { message: 'Trabajador eliminado correctamente.' };
  }

  async deleteDepartment(actor: AuthenticatedUser, id: string) {
    const existing = await this.usersRepo.findDepartmentById(id);
    if (!existing) {
      throw new NotFoundDomainError('Departamento no encontrado.');
    }

    try {
      await this.usersRepo.deleteDepartment(id);
    } catch {
      throw new ConflictDomainError(
        'No se puede eliminar el departamento porque tiene trabajadores, cargos o registros asociados.',
      );
    }

    return { message: 'Departamento eliminado correctamente.' };
  }

  async bulkCreateEmployees(actor: AuthenticatedUser, inputs: BulkEmployeeImportInput[]) {
    const result = await this.usersRepo.bulkImportEmployees(inputs);
    this.invalidateOptionsCache();
    return {
      message: `Carga masiva completada: ${result.created} trabajadores creados.`,
      created: result.created,
      errors: result.errors,
    };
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
    

    return updated;
  }

  async resetUserPassword(actor: AuthenticatedUser, id: string, newPassword: string) {
    const existing = await this.usersRepo.findUserById(id);
    if (!existing) {
      throw new NotFoundDomainError('Usuario no encontrado.');
    }

    const passwordHash = await this.hasher.hash(newPassword);
    await this.usersRepo.updateUserPassword(id, passwordHash);

    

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
    

    return { message: 'Usuario eliminado correctamente.' };
  }
}
