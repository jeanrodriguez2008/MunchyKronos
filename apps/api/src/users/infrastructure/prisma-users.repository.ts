import { Injectable } from '@nestjs/common';
import { EmploymentType, Gender, PayrollType, Prisma, Role } from '@prisma/client';
import { UserStatus } from '../../shared/domain/user-status';
import { PrismaService } from '../../shared/prisma/prisma.service';
import {
  resolveEffectivePermissions,
  UserRole,
} from '../../shared/security/permissions.constants';
import {
  BulkEmployeeImportInput,
  CreateDepartmentInput,
  CreateEmployeeInput,
  CreateLocationInput,
  CreatePositionInput,
  CreateUserInput,
  EmployeeOptionEntity,
  UpdateDepartmentInput,
  UpdateEmployeeInput,
  UpdatePositionInput,
  UpdateUserInput,
  UsersRepositoryPort,
} from '../application/ports/users-repository.port';
import {
  DepartmentEntity,
  EmployeeEntity,
  LocationEntity,
  PositionEntity,
  UserEntity,
} from '../domain/organization.entities';

@Injectable()
export class PrismaUsersRepository implements UsersRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async listDepartments(departmentIds?: string[]): Promise<DepartmentEntity[]> {
    const records = await this.prisma.department.findMany({
      where: departmentIds ? { id: { in: departmentIds } } : undefined,
      include: {
        managers: {
          include: { user: { select: { id: true, email: true } } },
        },
      },
      orderBy: { name: 'asc' },
    });
    return records.map((r) => this.mapDepartment(r));
  }

  async findDepartmentById(id: string): Promise<DepartmentEntity | null> {
    const record = await this.prisma.department.findUnique({
      where: { id },
      include: {
        managers: {
          include: { user: { select: { id: true, email: true } } },
        },
      },
    });
    return record ? this.mapDepartment(record) : null;
  }

  async createDepartment(input: CreateDepartmentInput): Promise<DepartmentEntity> {
    const record = await this.prisma.department.create({
      data: {
        code: input.code.toUpperCase(),
        name: input.name,
        description: input.description ?? null,
        defaultDailyHours: input.defaultDailyHours ?? 8,
        highBalanceAlertThreshold: input.highBalanceAlertThreshold ?? 5,
      },
      include: {
        managers: { include: { user: { select: { id: true, email: true } } } },
      },
    });
    return this.mapDepartment(record);
  }

  async updateDepartment(id: string, input: UpdateDepartmentInput): Promise<DepartmentEntity> {
    const record = await this.prisma.department.update({
      where: { id },
      data: input,
      include: {
        managers: { include: { user: { select: { id: true, email: true } } } },
      },
    });
    return this.mapDepartment(record);
  }

  async assignDepartmentManager(departmentId: string, userId: string): Promise<void> {
    await this.prisma.departmentManager.upsert({
      where: { userId_departmentId: { userId, departmentId } },
      update: {},
      create: { departmentId, userId },
    });
  }

  async removeDepartmentManager(departmentId: string, userId: string): Promise<void> {
    await this.prisma.departmentManager.deleteMany({
      where: { departmentId, userId },
    });
  }

  async listPositions(): Promise<PositionEntity[]> {
    return this.prisma.position.findMany({ orderBy: { name: 'asc' } });
  }

  async createPosition(input: CreatePositionInput): Promise<PositionEntity> {
    return this.prisma.position.create({
      data: {
        code: input.code.toUpperCase(),
        name: input.name,
        departmentId: input.departmentId ?? null,
      },
    });
  }

  async updatePosition(id: string, input: UpdatePositionInput): Promise<PositionEntity> {
    return this.prisma.position.update({
      where: { id },
      data: input,
    });
  }

  async listLocations(): Promise<LocationEntity[]> {
    return this.prisma.location.findMany({ orderBy: { name: 'asc' } });
  }

  async createLocation(input: CreateLocationInput): Promise<LocationEntity> {
    return this.prisma.location.create({
      data: {
        code: input.code.toUpperCase(),
        name: input.name,
      },
    });
  }

  async listEmployees(filter: {
    departmentIds?: string[];
    departmentId?: string;
    onlyActive?: boolean;
  }): Promise<EmployeeEntity[]> {
    const where: Prisma.EmployeeWhereInput = {};
    if (filter.departmentIds) {
      where.departmentId = { in: filter.departmentIds };
    } else if (filter.departmentId) {
      where.departmentId = filter.departmentId;
    }
    if (filter.onlyActive !== undefined) {
      where.isActive = filter.onlyActive;
    }

    const records = await this.prisma.employee.findMany({
      where,
      include: {
        department: { select: { name: true } },
        position: { select: { name: true } },
        location: { select: { name: true } },
        compensatoryBalance: { select: { availableBalance: true } },
      },
      orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
    });

    return records.map((r) => this.mapEmployee(r));
  }

  async listEmployeesPage(filter: {
    departmentId?: string;
    onlyActive?: boolean;
    page: number;
    pageSize: number;
  }): Promise<{ items: EmployeeEntity[]; total: number }> {
    const where: Prisma.EmployeeWhereInput = {};
    if (filter.departmentId) where.departmentId = filter.departmentId;
    if (filter.onlyActive !== undefined) where.isActive = filter.onlyActive;

    const [records, total] = await Promise.all([
      this.prisma.employee.findMany({
        where,
        include: {
          department: { select: { name: true } },
          position: { select: { name: true } },
          location: { select: { name: true } },
          compensatoryBalance: { select: { availableBalance: true } },
        },
        orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
        skip: (filter.page - 1) * filter.pageSize,
        take: filter.pageSize,
      }),
      this.prisma.employee.count({ where }),
    ]);

    return { items: records.map((r) => this.mapEmployee(r)), total };
  }

  async listEmployeeOptions(filter: {
    departmentIds?: string[];
    departmentId?: string;
    onlyActive?: boolean;
  }): Promise<EmployeeOptionEntity[]> {
    const where: Prisma.EmployeeWhereInput = {};
    if (filter.departmentIds) where.departmentId = { in: filter.departmentIds };
    else if (filter.departmentId) where.departmentId = filter.departmentId;
    if (filter.onlyActive !== undefined) where.isActive = filter.onlyActive;

    const rows = await this.prisma.employee.findMany({
      where,
      select: {
        id: true,
        employeeCode: true,
        firstName: true,
        lastName: true,
        departmentId: true,
        department: { select: { name: true } },
      },
      orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
    });

    return rows.map((r) => ({
      id: r.id,
      employeeCode: r.employeeCode,
      firstName: r.firstName,
      lastName: r.lastName,
      departmentId: r.departmentId,
      departmentName: r.department.name,
    }));
  }

  async findEmployeeById(id: string): Promise<EmployeeEntity | null> {
    const record = await this.prisma.employee.findUnique({
      where: { id },
      include: {
        department: { select: { name: true } },
        position: { select: { name: true } },
        location: { select: { name: true } },
        compensatoryBalance: { select: { availableBalance: true } },
      },
    });
    return record ? this.mapEmployee(record) : null;
  }

  async createEmployee(input: CreateEmployeeInput): Promise<EmployeeEntity> {
    const record = await this.prisma.employee.create({
      data: {
        employeeCode: input.employeeCode.toUpperCase(),
        nationalId: input.nationalId.toUpperCase(),
        firstName: input.firstName,
        lastName: input.lastName,
        hireDate: input.hireDate,
        dailyScheduledHours: input.dailyScheduledHours ?? 8,
        weeklyScheduledDays: input.weeklyScheduledDays ?? 5,
        departmentId: input.departmentId,
        positionId: input.positionId,
        locationId: input.locationId ?? null,
        employmentType: (input.employmentType as EmploymentType) ?? EmploymentType.FIJO,
        gender: (input.gender as Gender | null) ?? null,
        payrollType: (input.payrollType as PayrollType | null) ?? null,
        compensatoryBalance: { create: {} },
      },
      include: {
        department: { select: { name: true } },
        position: { select: { name: true } },
        location: { select: { name: true } },
        compensatoryBalance: { select: { availableBalance: true } },
      },
    });
    return this.mapEmployee(record);
  }

  async updateEmployee(id: string, input: UpdateEmployeeInput): Promise<EmployeeEntity> {
    const record = await this.prisma.employee.update({
      where: { id },
      data: input,
      include: {
        department: { select: { name: true } },
        position: { select: { name: true } },
        location: { select: { name: true } },
        compensatoryBalance: { select: { availableBalance: true } },
      },
    });
    return this.mapEmployee(record);
  }

  async deleteEmployee(id: string): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      // El balance compensatorio se crea automáticamente; eliminarlo permite
      // borrar trabajadores sin actividad. Si hay registros reales (compensatorios,
      // permisos, ledger), la FK Restrict hará fallar la transacción.
      await tx.compensatoryBalance.deleteMany({ where: { employeeId: id } });
      await tx.employee.delete({ where: { id } });
    });
  }

  async deleteDepartment(id: string): Promise<void> {
    await this.prisma.department.delete({ where: { id } });
  }

  async bulkImportEmployees(
    inputs: BulkEmployeeImportInput[],
  ): Promise<{ created: number; errors: string[] }> {
    // Cargar catálogos existentes una sola vez para resolver o crear por nombre.
    const [departments, positions, locations] = await Promise.all([
      this.prisma.department.findMany({ select: { id: true, code: true, name: true } }),
      this.prisma.position.findMany({ select: { id: true, code: true, name: true } }),
      this.prisma.location.findMany({ select: { id: true, code: true, name: true } }),
    ]);

    const deptByKey = new Map(departments.map((d) => [normalize(d.name), d]));
    const posByKey = new Map(positions.map((p) => [normalize(p.name), p]));
    const locByKey = new Map(locations.map((l) => [normalize(l.name), l]));

    const usedDeptCodes = new Set(departments.map((d) => d.code));
    const usedPosCodes = new Set(positions.map((p) => p.code));
    const usedLocCodes = new Set(locations.map((l) => l.code));

    let created = 0;
    const errors: string[] = [];

    for (const input of inputs) {
      try {
        const dept = await this.resolveOrCreate(
          deptByKey,
          normalize(input.departmentName),
          input.departmentName,
          'DEP',
          usedDeptCodes,
          (code, name) => this.prisma.department.create({ data: { code, name } }),
        );
        const pos = await this.resolveOrCreate(
          posByKey,
          normalize(input.positionName),
          input.positionName,
          'POS',
          usedPosCodes,
          (code, name) =>
            this.prisma.position.create({ data: { code, name, departmentId: dept.id } }),
        );
        const loc = await this.resolveOrCreate(
          locByKey,
          normalize(input.locationName),
          input.locationName,
          'LOC',
          usedLocCodes,
          (code, name) => this.prisma.location.create({ data: { code, name } }),
        );

        await this.createEmployee({
          employeeCode: input.employeeCode,
          nationalId: input.nationalId,
          firstName: input.firstName,
          lastName: input.lastName,
          hireDate: input.hireDate,
          departmentId: dept.id,
          positionId: pos.id,
          locationId: loc.id,
          employmentType: input.employmentType,
          gender: input.gender,
          payrollType: input.payrollType,
        });
        created++;
      } catch (e) {
        const msg = e instanceof Error ? e.message : 'Error desconocido';
        errors.push(`${input.employeeCode}: ${msg}`);
      }
    }

    return { created, errors };
  }

  private async resolveOrCreate(
    map: Map<string, { id: string; code: string; name: string }>,
    key: string,
    name: string,
    prefix: string,
    usedCodes: Set<string>,
    createFn: (code: string, name: string) => Promise<{ id: string; code: string; name: string }>,
  ): Promise<{ id: string; code: string; name: string }> {
    const existing = map.get(key);
    if (existing) return existing;
    const code = uniqueCode(slugify(name, prefix), usedCodes);
    const created = await createFn(code, name);
    usedCodes.add(code);
    map.set(key, created);
    return created;
  }

  async listUsers(): Promise<UserEntity[]> {
    // El webmaster es un superusuario oculto: no se lista en la gestión de usuarios.
    const webmasterEmail = process.env.WEBMASTER_EMAIL ?? 'webmaster@munchy.com';
    const records = await this.prisma.user.findMany({
      where: { email: { not: webmasterEmail } },
      include: {
        employee: { select: { id: true } },
        managedDepartments: { select: { departmentId: true } },
      },
      orderBy: { email: 'asc' },
    });
    return records.map((r) => this.mapUser(r));
  }

  async findUserById(id: string): Promise<UserEntity | null> {
    const record = await this.prisma.user.findUnique({
      where: { id },
      include: {
        employee: { select: { id: true } },
        managedDepartments: { select: { departmentId: true } },
      },
    });
    return record ? this.mapUser(record) : null;
  }

  async createUser(input: CreateUserInput): Promise<UserEntity> {
    const created = await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: input.email,
          passwordHash: input.passwordHash,
          role: input.role as Role,
          grantedPermissions: input.grantedPermissions ?? [],
          revokedPermissions: input.revokedPermissions ?? [],
          managedDepartments: input.managedDepartmentIds?.length
            ? {
                createMany: {
                  data: input.managedDepartmentIds.map((departmentId) => ({ departmentId })),
                },
              }
            : undefined,
        },
      });

      if (input.employeeId) {
        await tx.employee.update({
          where: { id: input.employeeId },
          data: { userId: user.id },
        });
      }

      return tx.user.findUniqueOrThrow({
        where: { id: user.id },
        include: {
          employee: { select: { id: true } },
          managedDepartments: { select: { departmentId: true } },
        },
      });
    });

    return this.mapUser(created);
  }

  async updateUser(id: string, input: UpdateUserInput): Promise<UserEntity> {
    const updated = await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id },
        data: {
          ...(input.role !== undefined ? { role: input.role as Role } : {}),
          ...(input.grantedPermissions !== undefined
            ? { grantedPermissions: input.grantedPermissions }
            : {}),
          ...(input.revokedPermissions !== undefined
            ? { revokedPermissions: input.revokedPermissions }
            : {}),
          ...(input.status !== undefined
            ? { status: input.status as 'PENDING' | 'ACTIVE' | 'BLOCKED' }
            : {}),
        },
      });

      if (input.managedDepartmentIds !== undefined) {
        await tx.departmentManager.deleteMany({ where: { userId: id } });
        if (input.managedDepartmentIds.length > 0) {
          await tx.departmentManager.createMany({
            data: input.managedDepartmentIds.map((departmentId) => ({
              userId: id,
              departmentId,
            })),
          });
        }
      }

      if (input.employeeId !== undefined) {
        await tx.employee.updateMany({
          where: { userId: id },
          data: { userId: null },
        });
        if (input.employeeId) {
          await tx.employee.update({
            where: { id: input.employeeId },
            data: { userId: id },
          });
        }
      }

      return tx.user.findUniqueOrThrow({
        where: { id },
        include: {
          employee: { select: { id: true } },
          managedDepartments: { select: { departmentId: true } },
        },
      });
    });

    return this.mapUser(updated);
  }

  async updateUserStatus(id: string, status: UserStatus): Promise<UserEntity> {
    const updated = await this.prisma.user.update({
      where: { id },
      data: {
        status: status as 'PENDING' | 'ACTIVE' | 'BLOCKED',
        ...(status === 'BLOCKED' ? { refreshTokenHash: null } : {}),
      },
      include: {
        employee: { select: { id: true } },
        managedDepartments: { select: { departmentId: true } },
      },
    });

    return this.mapUser(updated);
  }

  async updateUserPassword(id: string, passwordHash: string): Promise<void> {
    await this.prisma.user.update({
      where: { id },
      data: {
        passwordHash,
        refreshTokenHash: null,
        resetPasswordToken: null,
        resetPasswordExpiresAt: null,
      },
    });
  }

  async deleteUser(id: string): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      // Desvincular ficha de trabajador antes de eliminar.
      await tx.employee.updateMany({
        where: { userId: id },
        data: { userId: null },
      });

      await tx.departmentManager.deleteMany({ where: { userId: id } });

      await tx.user.delete({ where: { id } });
    });
  }

  private mapDepartment(r: {
    id: string;
    code: string;
    name: string;
    description: string | null;
    defaultDailyHours: unknown;
    highBalanceAlertThreshold: unknown;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
    managers: { user: { id: string; email: string } }[];
  }): DepartmentEntity {
    return {
      id: r.id,
      code: r.code,
      name: r.name,
      description: r.description,
      defaultDailyHours: Number(r.defaultDailyHours),
      highBalanceAlertThreshold: Number(r.highBalanceAlertThreshold),
      isActive: r.isActive,
      managers: r.managers.map((m) => ({ userId: m.user.id, email: m.user.email })),
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
    };
  }

  private mapEmployee(r: {
    id: string;
    employeeCode: string;
    nationalId: string;
    firstName: string;
    lastName: string;
    hireDate: Date;
    dailyScheduledHours: unknown;
    weeklyScheduledDays: number;
    departmentId: string;
    department: { name: string };
    positionId: string;
    position: { name: string };
    locationId: string | null;
    location: { name: string } | null;
    userId: string | null;
    employmentType: string;
    gender: string | null;
    payrollType: string | null;
    compensatoryBalance: { availableBalance: unknown } | null;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
  }): EmployeeEntity {
    return {
      id: r.id,
      employeeCode: r.employeeCode,
      nationalId: r.nationalId,
      firstName: r.firstName,
      lastName: r.lastName,
      hireDate: r.hireDate,
      dailyScheduledHours: Number(r.dailyScheduledHours),
      weeklyScheduledDays: r.weeklyScheduledDays,
      departmentId: r.departmentId,
      departmentName: r.department.name,
      positionId: r.positionId,
      positionName: r.position.name,
      locationId: r.locationId,
      locationName: r.location?.name ?? null,
      userId: r.userId,
      employmentType: r.employmentType as EmploymentType,
      gender: r.gender as Gender | null,
      payrollType: r.payrollType as PayrollType | null,
      yearsOfService: serviceYearsMonths(r.hireDate).years,
      monthsOfService: serviceYearsMonths(r.hireDate).months,
      availableCompensatoryBalance: Number(r.compensatoryBalance?.availableBalance ?? 0),
      isActive: r.isActive,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
    };
  }

  private mapUser(r: {
    id: string;
    email: string;
    role: string;
    status: string;
    grantedPermissions: string[];
    revokedPermissions: string[];
    lastLoginAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
    employee: { id: string } | null;
    managedDepartments: { departmentId: string }[];
  }): UserEntity {
    const role = r.role as UserRole;
    return {
      id: r.id,
      email: r.email,
      role,
      grantedPermissions: r.grantedPermissions,
      revokedPermissions: r.revokedPermissions,
      effectivePermissions: resolveEffectivePermissions(
        role,
        r.grantedPermissions,
        r.revokedPermissions,
      ),
      status: r.status as UserStatus,
      lastLoginAt: r.lastLoginAt,
      employeeId: r.employee?.id ?? null,
      managedDepartmentIds: r.managedDepartments.map((m) => m.departmentId),
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
    };
  }
}

function normalize(value: string): string {
  return (value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function slugify(name: string, prefix: string): string {
  const slug =
    (name ?? '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 30) || 'GEN';
  return `${prefix}-${slug}`;
}

function uniqueCode(base: string, usedCodes: Set<string>): string {
  if (!usedCodes.has(base)) return base;
  let i = 2;
  while (usedCodes.has(`${base}-${i}`)) i++;
  return `${base}-${i}`;
}

function serviceYearsMonths(hire: Date): { years: number; months: number } {
  const now = new Date();
  let years = now.getUTCFullYear() - hire.getUTCFullYear();
  let months = now.getUTCMonth() - hire.getUTCMonth();
  if (months < 0 || (months === 0 && now.getUTCDate() < hire.getUTCDate())) {
    years -= 1;
    months += 12;
  }
  if (years < 0) {
    years = 0;
    months = 0;
  }
  return { years, months };
}
