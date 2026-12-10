import { Injectable } from '@nestjs/common';
import { Prisma, Role } from '@prisma/client';
import { UserStatus } from '../../shared/domain/user-status';
import { PrismaService } from '../../shared/prisma/prisma.service';
import {
  resolveEffectivePermissions,
  UserRole,
} from '../../shared/security/permissions.constants';
import {
  AuditLogFilter,
  CreateDepartmentInput,
  CreateEmployeeInput,
  CreatePositionInput,
  CreateUserInput,
  UpdateDepartmentInput,
  UpdateEmployeeInput,
  UpdatePositionInput,
  UpdateUserInput,
  UsersRepositoryPort,
} from '../application/ports/users-repository.port';
import {
  AuditLogRecord,
  DepartmentEntity,
  EmployeeEntity,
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
        compensatoryBalance: { select: { availableBalance: true } },
      },
      orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
    });

    return records.map((r) => this.mapEmployee(r));
  }

  async findEmployeeById(id: string): Promise<EmployeeEntity | null> {
    const record = await this.prisma.employee.findUnique({
      where: { id },
      include: {
        department: { select: { name: true } },
        position: { select: { name: true } },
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
        compensatoryBalance: { create: {} },
      },
      include: {
        department: { select: { name: true } },
        position: { select: { name: true } },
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
        compensatoryBalance: { select: { availableBalance: true } },
      },
    });
    return this.mapEmployee(record);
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

  async listAuditLogs(
    filter: AuditLogFilter,
  ): Promise<{ items: AuditLogRecord[]; total: number }> {
    const where: Prisma.AuditLogWhereInput = {};
    if (filter.entityType) where.entityType = filter.entityType;
    if (filter.actorId) where.actorId = filter.actorId;
    if (filter.departmentId) where.departmentId = filter.departmentId;
    if (filter.from || filter.to) {
      where.createdAt = {
        ...(filter.from ? { gte: filter.from } : {}),
        ...(filter.to ? { lte: filter.to } : {}),
      };
    }

    const [items, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        where,
        include: { actor: { select: { email: true } } },
        orderBy: { createdAt: 'desc' },
        take: filter.limit ?? 50,
        skip: filter.offset ?? 0,
      }),
      this.prisma.auditLog.count({ where }),
    ]);

    return {
      total,
      items: items.map((row) => ({
        id: row.id,
        actorId: row.actorId,
        actorEmail: row.actor.email,
        actorRole: row.actorRole as UserRole,
        action: row.action,
        entityType: row.entityType,
        entityId: row.entityId,
        departmentId: row.departmentId,
        reason: row.reason,
        previousState: row.previousState as Record<string, unknown> | null,
        newState: row.newState as Record<string, unknown> | null,
        createdAt: row.createdAt,
      })),
    };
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
    userId: string | null;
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
      userId: r.userId,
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
