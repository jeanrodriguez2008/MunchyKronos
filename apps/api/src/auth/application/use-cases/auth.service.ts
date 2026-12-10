import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService, JwtSignOptions } from '@nestjs/jwt';
import { ForbiddenDomainError } from '../../../shared/domain/domain.error';
import { resolveEffectivePermissions } from '../../../shared/security/permissions.constants';
import { AuthAccount, JwtTokenPayload } from '../../domain/auth-user.entity';
import {
  AUTH_REPOSITORY_PORT,
  AuthRepositoryPort,
} from '../ports/auth-repository.port';
import {
  PASSWORD_HASHER_PORT,
  PasswordHasherPort,
} from '../ports/password-hasher.port';

export interface AuthTokensResponse {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    email: string;
    role: string;
    effectivePermissions: string[];
    employee: AuthAccount['employee'];
    managedDepartmentIds: string[];
  };
}

@Injectable()
export class AuthService {
  constructor(
    @Inject(AUTH_REPOSITORY_PORT)
    private readonly authRepo: AuthRepositoryPort,
    @Inject(PASSWORD_HASHER_PORT)
    private readonly hasher: PasswordHasherPort,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async login(email: string, password: string): Promise<AuthTokensResponse> {
    const account = await this.authRepo.findByEmail(email.trim().toLowerCase());
    if (!account) {
      throw new UnauthorizedException('Credenciales inválidas.');
    }
    if (!account.isActive) {
      throw new ForbiddenDomainError('Usuario inactivo. Contacte al departamento de Nómina/TI.');
    }

    const passwordValid = await this.hasher.compare(password, account.passwordHash);
    if (!passwordValid) {
      throw new UnauthorizedException('Credenciales inválidas.');
    }

    return this.issueTokensAndPersistSession(account, true);
  }

  async refresh(refreshToken: string): Promise<AuthTokensResponse> {
    let payload: JwtTokenPayload;
    try {
      payload = await this.jwtService.verifyAsync<JwtTokenPayload>(refreshToken, {
        secret: this.getRefreshSecret(),
      });
    } catch {
      throw new UnauthorizedException('Refresh token inválido o expirado.');
    }

    const account = await this.authRepo.findById(payload.sub);
    if (!account || !account.isActive || !account.refreshTokenHash) {
      throw new UnauthorizedException('Sesión inválida o revocada.');
    }

    const tokenMatches = await this.hasher.compare(refreshToken, account.refreshTokenHash);
    if (!tokenMatches) {
      throw new UnauthorizedException('Refresh token revocado.');
    }

    return this.issueTokensAndPersistSession(account, false);
  }

  async logout(userId: string): Promise<void> {
    await this.authRepo.updateSessionTokens(userId, null);
  }

  async getProfile(userId: string) {
    const account = await this.authRepo.findById(userId);
    if (!account || !account.isActive) {
      throw new UnauthorizedException('Usuario no disponible.');
    }

    return {
      id: account.id,
      email: account.email,
      role: account.role,
      effectivePermissions: resolveEffectivePermissions(
        account.role,
        account.grantedPermissions,
        account.revokedPermissions,
      ),
      employee: account.employee,
      managedDepartmentIds: account.managedDepartmentIds,
    };
  }

  private async issueTokensAndPersistSession(
    account: AuthAccount,
    updateLoginTimestamp: boolean,
  ): Promise<AuthTokensResponse> {
    const payload: JwtTokenPayload = {
      sub: account.id,
      email: account.email,
      role: account.role,
    };

    const accessExpiresIn = (this.configService.get<string>('JWT_EXPIRES_IN') ??
      '15m') as JwtSignOptions['expiresIn'];
    const refreshExpiresIn = (this.configService.get<string>('JWT_REFRESH_EXPIRES_IN') ??
      '7d') as JwtSignOptions['expiresIn'];

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, {
        secret: this.getAccessSecret(),
        expiresIn: accessExpiresIn,
      }),
      this.jwtService.signAsync(payload, {
        secret: this.getRefreshSecret(),
        expiresIn: refreshExpiresIn,
      }),
    ]);

    const refreshTokenHash = await this.hasher.hash(refreshToken);
    await this.authRepo.updateSessionTokens(
      account.id,
      refreshTokenHash,
      updateLoginTimestamp ? new Date() : undefined,
    );

    return {
      accessToken,
      refreshToken,
      user: {
        id: account.id,
        email: account.email,
        role: account.role,
        effectivePermissions: resolveEffectivePermissions(
          account.role,
          account.grantedPermissions,
          account.revokedPermissions,
        ),
        employee: account.employee,
        managedDepartmentIds: account.managedDepartmentIds,
      },
    };
  }

  private getAccessSecret(): string {
    return this.configService.get<string>('JWT_SECRET') ?? 'dev-jwt-secret-change-in-prod';
  }

  private getRefreshSecret(): string {
    return (
      this.configService.get<string>('JWT_REFRESH_SECRET') ??
      'dev-jwt-refresh-secret-change-in-prod'
    );
  }
}
