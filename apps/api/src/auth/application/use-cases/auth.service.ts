import { createHash, randomBytes } from 'node:crypto';
import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService, JwtSignOptions } from '@nestjs/jwt';
import {
  ConflictDomainError,
  ForbiddenDomainError,
  ValidationDomainError,
} from '../../../shared/domain/domain.error';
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

function sha256(input: string): string {
  return createHash('sha256').update(input).digest('hex');
}

function normalizeAnswer(input: string): string {
  return input.trim().toLowerCase();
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

    this.assertAccountUsable(account);

    const passwordValid = await this.hasher.compare(password, account.passwordHash);
    if (!passwordValid) {
      throw new UnauthorizedException('Credenciales inválidas.');
    }

    return this.issueTokensAndPersistSession(account, true);
  }

  async register(
    email: string,
    password: string,
    securityQuestion: string,
    securityAnswer: string,
  ) {
    const normalized = email.trim().toLowerCase();
    const exists = await this.authRepo.emailExists(normalized);
    if (exists) {
      throw new ConflictDomainError('Ya existe una cuenta con este correo electrónico.');
    }

    const passwordHash = await this.hasher.hash(password);
    const securityAnswerHash = await this.hasher.hash(normalizeAnswer(securityAnswer));
    await this.authRepo.createAccount({
      email: normalized,
      passwordHash,
      status: 'PENDING',
      securityQuestion: securityQuestion.trim(),
      securityAnswerHash,
    });

    return {
      message:
        'Cuenta creada correctamente. Queda pendiente de aprobación por el webmaster.',
    };
  }

  async getSecurityQuestion(email: string) {
    const normalized = email.trim().toLowerCase();
    const question = await this.authRepo.getSecurityQuestion(normalized);
    return { securityQuestion: question };
  }

  async forgotPassword(email: string, securityAnswer: string) {
    const normalized = email.trim().toLowerCase();
    const account = await this.authRepo.findByEmail(normalized);

    if (!account || !account.securityAnswerHash) {
      // No revelar si el correo existe o no.
      return {
        message: 'Si el correo está registrado, recibirás un enlace de recuperación.',
      };
    }

    const answerValid = await this.hasher.compare(
      normalizeAnswer(securityAnswer),
      account.securityAnswerHash,
    );
    if (!answerValid) {
      throw new ValidationDomainError('La respuesta de seguridad es incorrecta.');
    }

    const token = randomBytes(32).toString('hex');
    const tokenHash = sha256(token);
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hora

    await this.authRepo.setResetPasswordToken(account.id, tokenHash, expiresAt);

    // TODO: integrar proveedor de correo (Resend/SendGrid/SMTP) para enviar el enlace.
    // En modo desarrollo se devuelve el token para poder probar el flujo.
    return {
      message: 'Se generó un enlace de recuperación (válido por 1 hora).',
      resetToken: token,
    };
  }

  async resetPassword(token: string, newPassword: string) {
    const tokenHash = sha256(token);
    const account = await this.authRepo.findByResetPasswordToken(tokenHash);

    if (!account) {
      throw new ValidationDomainError('El enlace de recuperación es inválido o ha expirado.');
    }

    const passwordHash = await this.hasher.hash(newPassword);
    await this.authRepo.updatePassword(account.id, passwordHash);

    return { message: 'Contraseña restablecida correctamente.' };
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
    if (!account || !account.refreshTokenHash) {
      throw new UnauthorizedException('Sesión inválida o revocada.');
    }

    this.assertAccountUsable(account);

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
    if (!account || account.status !== 'ACTIVE') {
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

  private assertAccountUsable(account: AuthAccount): void {
    if (account.status === 'PENDING') {
      throw new ForbiddenDomainError(
        'Tu cuenta está pendiente de aprobación por el webmaster.',
      );
    }
    if (account.status === 'BLOCKED') {
      throw new ForbiddenDomainError('Tu cuenta está bloqueada. Contacta al webmaster.');
    }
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
