import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { ForbiddenDomainError } from '../../../shared/domain/domain.error';
import { AuthAccount } from '../../domain/auth-user.entity';
import { AuthRepositoryPort } from '../ports/auth-repository.port';
import { PasswordHasherPort } from '../ports/password-hasher.port';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  const sampleAccount: AuthAccount = {
    id: 'user-1',
    email: 'manager@munchy.com.ve',
    passwordHash: 'hashed-pw',
    role: 'AREA_MANAGER',
    grantedPermissions: [],
    revokedPermissions: [],
    status: 'ACTIVE',
    refreshTokenHash: 'hashed-rt',
    securityAnswerHash: null,
    employee: {
      id: 'emp-1',
      employeeCode: 'MK-002',
      firstName: 'María',
      lastName: 'Pérez',
      departmentId: 'dept-prod',
      departmentName: 'Producción',
      availableBalance: 2.5,
    },
    managedDepartmentIds: ['dept-prod'],
  };

  const makeService = (overrides?: Partial<AuthRepositoryPort>) => {
    const authRepo: AuthRepositoryPort = {
      findByEmail: jest.fn().mockResolvedValue(sampleAccount),
      findById: jest.fn().mockResolvedValue(sampleAccount),
      updateSessionTokens: jest.fn().mockResolvedValue(undefined),
      createAccount: jest.fn().mockResolvedValue(sampleAccount),
      emailExists: jest.fn().mockResolvedValue(false),
      getSecurityQuestion: jest.fn().mockResolvedValue(null),
      setResetPasswordToken: jest.fn().mockResolvedValue(undefined),
      findByResetPasswordToken: jest.fn().mockResolvedValue(null),
      updatePassword: jest.fn().mockResolvedValue(undefined),
      ...overrides,
    };
    const hasher: PasswordHasherPort = {
      hash: jest.fn().mockResolvedValue('hashed-token'),
      compare: jest.fn().mockResolvedValue(true),
    };
    const jwtService = {
      signAsync: jest.fn().mockResolvedValue('signed-jwt'),
      verifyAsync: jest.fn().mockResolvedValue({ sub: 'user-1', email: sampleAccount.email, role: 'AREA_MANAGER' }),
    } as unknown as JwtService;
    const configService = {
      get: jest.fn().mockReturnValue(undefined),
    } as unknown as ConfigService;

    return {
      service: new AuthService(authRepo, hasher, jwtService, configService),
      authRepo,
      hasher,
    };
  };

  it('emite tokens y persiste hash de refresh token al hacer login válido', async () => {
    const { service, authRepo } = makeService();
    const res = await service.login('MANAGER@MUNCHY.COM.VE', 'secret123');

    expect(res.accessToken).toBe('signed-jwt');
    expect(res.user.role).toBe('AREA_MANAGER');
    expect(res.user.managedDepartmentIds).toEqual(['dept-prod']);
    expect(authRepo.updateSessionTokens).toHaveBeenCalledWith(
      'user-1',
      'hashed-token',
      expect.any(Date),
    );
  });

  it('rechaza usuarios inactivos con ForbiddenDomainError', async () => {
    const { service } = makeService({
      findByEmail: jest.fn().mockResolvedValue({ ...sampleAccount, status: 'BLOCKED' }),
    });

    await expect(service.login('manager@munchy.com.ve', 'secret123')).rejects.toThrow(
      ForbiddenDomainError,
    );
  });

  it('rechaza contraseña incorrecta con UnauthorizedException', async () => {
    const { service, hasher } = makeService();
    (hasher.compare as jest.Mock).mockResolvedValueOnce(false);

    await expect(service.login('manager@munchy.com.ve', 'wrong')).rejects.toThrow(
      UnauthorizedException,
    );
  });
});
