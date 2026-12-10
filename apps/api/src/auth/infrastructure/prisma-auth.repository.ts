import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../shared/prisma/prisma.service';
import { UserStatus } from '../../shared/domain/user-status';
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

  async createAccount(input: {
    email: string;
    passwordHash: string;
    status: UserStatus;
    securityQuestion: string;
    securityAnswerHash: string;
  }): Promise<AuthAccount> {
    const user = await this.prisma.user.create({
      data: {
        email: input.email,
        passwordHash: input.passwordHash,
        status: input.status as 'PENDING' | 'ACTIVE' | 'BLOCKED',
        securityQuestion: input.securityQuestion,
        securityAnswerHash: input.securityAnswerHash,
      },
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

    return this.toDomain(user);
  }

  async emailExists(email: string): Promise<boolean> {
    const count = await this.prisma.user.count({ where: { email } });
    return count > 0;
  }

  async getSecurityQuestion(email: string): Promise<string | null> {
    const user = await this.prisma.user.findUnique({
      where: { email },
      select: { securityQuestion: true },
    });
    return user?.securityQuestion ?? null;
  }

  async setResetPasswordToken(
    userId: string,
    tokenHash: string | null,
    expiresAt: Date | null,
  ): Promise<void> {
    await this.prisma.user.update({
      where: { id: userId },
      data: {
        resetPasswordToken: tokenHash,
        resetPasswordExpiresAt: expiresAt,
      },
    });
  }

  async findByResetPasswordToken(tokenHash: string): Promise<AuthAccount | null> {
    const user = await this.prisma.user.findFirst({
      where: {
        resetPasswordToken: tokenHash,
        resetPasswordExpiresAt: { gt: new Date() },
      },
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

  async updatePassword(userId: string, passwordHash: string): Promise<void> {
    await this.prisma.user.update({
      where: { id: userId },
      data: {
        passwordHash,
        resetPasswordToken: null,
        resetPasswordExpiresAt: null,
        refreshTokenHash: null,
      },
    });
  }

  private toDomain(record: {
    id: string;
    email: string;
    passwordHash: string;
    role: string;
    status: string;
    grantedPermissions: string[];
    revokedPermissions: string[];
    refreshTokenHash: string | null;
    securityAnswerHash: string | null;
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
      status: record.status as UserStatus,
      refreshTokenHash: record.refreshTokenHash,
      securityAnswerHash: record.securityAnswerHash,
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
