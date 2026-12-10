import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../shared/prisma/prisma.service';
import { UserRole } from '../../shared/security/permissions.constants';
import { AuthRepositoryPort } from '../application/ports/auth-repository.port';
import { AuthAccount } from '../domain/auth-user.entity';

@Injectable()
export class PrismaAuthRepository implements AuthRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async findByEmail(email: string): Promise<AuthAccount | null> {
    const user = await this.prisma.user.findUnique({
      where: { email },
      include: {
        managedDepartments: { select: { departmentId: true } },
        employee: {
          include: {
            department: { select: { id: true, name: true } },
            compensatoryBalance: { select: { availableBalance: true } },
          },
        },
      },
    });

    return user ? this.toDomain(user) : null;
  }

  async findById(userId: string): Promise<AuthAccount | null> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        managedDepartments: { select: { departmentId: true } },
        employee: {
          include: {
            department: { select: { id: true, name: true } },
            compensatoryBalance: { select: { availableBalance: true } },
          },
        },
      },
    });

    return user ? this.toDomain(user) : null;
  }

  async updateSessionTokens(
    userId: string,
    refreshTokenHash: string | null,
    lastLoginAt?: Date,
  ): Promise<void> {
    await this.prisma.user.update({
      where: { id: userId },
      data: {
        refreshTokenHash,
        ...(lastLoginAt ? { lastLoginAt } : {}),
      },
    });
  }

  private toDomain(record: {
    id: string;
    email: string;
    passwordHash: string;
    role: string;
    grantedPermissions: string[];
    revokedPermissions: string[];
    isActive: boolean;
    refreshTokenHash: string | null;
    managedDepartments: { departmentId: string }[];
    employee: {
      id: string;
      employeeCode: string;
      firstName: string;
      lastName: string;
      departmentId: string;
      department: { id: string; name: string };
      compensatoryBalance: { availableBalance: unknown } | null;
    } | null;
  }): AuthAccount {
    return {
      id: record.id,
      email: record.email,
      passwordHash: record.passwordHash,
      role: record.role as UserRole,
      grantedPermissions: record.grantedPermissions,
      revokedPermissions: record.revokedPermissions,
      isActive: record.isActive,
      refreshTokenHash: record.refreshTokenHash,
      managedDepartmentIds: record.managedDepartments.map((m) => m.departmentId),
      employee: record.employee
        ? {
            id: record.employee.id,
            employeeCode: record.employee.employeeCode,
            firstName: record.employee.firstName,
            lastName: record.employee.lastName,
            departmentId: record.employee.departmentId,
            departmentName: record.employee.department.name,
            availableBalance: Number(
              record.employee.compensatoryBalance?.availableBalance ?? 0,
            ),
          }
        : null,
    };
  }
}
