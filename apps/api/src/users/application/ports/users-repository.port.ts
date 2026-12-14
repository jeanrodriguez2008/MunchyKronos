import { EmploymentType } from '../../../shared/domain/employment-type';
import { Gender } from '../../../shared/domain/gender';
import { PayrollType } from '../../../shared/domain/payroll-type';
import { UserStatus } from '../../../shared/domain/user-status';
import { UserRole } from '../../../shared/security/permissions.constants';
import {
  DepartmentEntity,
  EmployeeEntity,
  LocationEntity,
  PositionEntity,
  UserEntity,
} from '../../domain/organization.entities';

export const USERS_REPOSITORY_PORT = Symbol('USERS_REPOSITORY_PORT');

/** Datos mínimos de un trabajador para llenar selectores. */
export interface EmployeeOptionEntity {
  id: string;
  employeeCode: string;
  firstName: string;
  lastName: string;
  departmentId: string;
  departmentName: string | null;
}

export interface CreateDepartmentInput {
  code: string;
  name: string;
  description?: string | null;
  defaultDailyHours?: number;
  highBalanceAlertThreshold?: number;
}

export interface UpdateDepartmentInput {
  name?: string;
  description?: string | null;
  defaultDailyHours?: number;
  highBalanceAlertThreshold?: number;
  isActive?: boolean;
}

export interface CreatePositionInput {
  code: string;
  name: string;
  departmentId?: string | null;
}

export interface UpdatePositionInput {
  name?: string;
  departmentId?: string | null;
  isActive?: boolean;
}

export interface CreateLocationInput {
  code: string;
  name: string;
}

export interface CreateEmployeeInput {
  employeeCode: string;
  nationalId: string;
  firstName: string;
  lastName: string;
  hireDate: Date;
  dailyScheduledHours?: number;
  weeklyScheduledDays?: number;
  departmentId: string;
  positionId: string;
  locationId?: string | null;
  employmentType?: EmploymentType;
  gender?: Gender | null;
  payrollType?: PayrollType | null;
}

export interface UpdateEmployeeInput {
  firstName?: string;
  lastName?: string;
  dailyScheduledHours?: number;
  weeklyScheduledDays?: number;
  departmentId?: string;
  positionId?: string;
  locationId?: string | null;
  employmentType?: EmploymentType;
  gender?: Gender | null;
  payrollType?: PayrollType | null;
  isActive?: boolean;
}

export interface BulkEmployeeImportInput {
  employeeCode: string;
  nationalId: string;
  firstName: string;
  lastName: string;
  hireDate: Date;
  employmentType?: EmploymentType;
  gender?: Gender | null;
  payrollType?: PayrollType | null;
  departmentName: string;
  positionName: string;
  locationName: string;
}

export interface CreateUserInput {
  email: string;
  passwordHash: string;
  role: UserRole;
  grantedPermissions?: string[];
  revokedPermissions?: string[];
  employeeId?: string | null;
  managedDepartmentIds?: string[];
}

export interface UpdateUserInput {
  role?: UserRole;
  grantedPermissions?: string[];
  revokedPermissions?: string[];
  status?: UserStatus;
  employeeId?: string | null;
  managedDepartmentIds?: string[];
}

export interface UsersRepositoryPort {
  listDepartments(departmentIds?: string[]): Promise<DepartmentEntity[]>;
  findDepartmentById(id: string): Promise<DepartmentEntity | null>;
  createDepartment(input: CreateDepartmentInput): Promise<DepartmentEntity>;
  updateDepartment(id: string, input: UpdateDepartmentInput): Promise<DepartmentEntity>;
  assignDepartmentManager(departmentId: string, userId: string): Promise<void>;
  removeDepartmentManager(departmentId: string, userId: string): Promise<void>;

  listPositions(): Promise<PositionEntity[]>;
  createPosition(input: CreatePositionInput): Promise<PositionEntity>;
  updatePosition(id: string, input: UpdatePositionInput): Promise<PositionEntity>;

  listLocations(): Promise<LocationEntity[]>;
  createLocation(input: CreateLocationInput): Promise<LocationEntity>;

  listEmployees(filter: {
    departmentIds?: string[];
    departmentId?: string;
    onlyActive?: boolean;
  }): Promise<EmployeeEntity[]>;
  listEmployeesPage(filter: {
    departmentId?: string;
    onlyActive?: boolean;
    page: number;
    pageSize: number;
  }): Promise<{ items: EmployeeEntity[]; total: number }>;
  listEmployeeOptions(filter: {
    departmentIds?: string[];
    departmentId?: string;
    onlyActive?: boolean;
  }): Promise<EmployeeOptionEntity[]>;
  findEmployeeById(id: string): Promise<EmployeeEntity | null>;
  createEmployee(input: CreateEmployeeInput): Promise<EmployeeEntity>;
  updateEmployee(id: string, input: UpdateEmployeeInput): Promise<EmployeeEntity>;
  deleteEmployee(id: string): Promise<void>;
  deleteDepartment(id: string): Promise<void>;
  bulkImportEmployees(
    inputs: BulkEmployeeImportInput[],
  ): Promise<{ created: number; errors: string[] }>;

  listUsers(): Promise<UserEntity[]>;
  findUserById(id: string): Promise<UserEntity | null>;
  createUser(input: CreateUserInput): Promise<UserEntity>;
  updateUser(id: string, input: UpdateUserInput): Promise<UserEntity>;
  updateUserStatus(id: string, status: UserStatus): Promise<UserEntity>;
  updateUserPassword(id: string, passwordHash: string): Promise<void>;
  deleteUser(id: string): Promise<void>;
}
