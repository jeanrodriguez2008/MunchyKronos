import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { AuthenticatedUser } from '../../shared/security/authenticated-user.interface';
import { resolveEffectivePermissions } from '../../shared/security/permissions.constants';
import {
  AUTH_REPOSITORY_PORT,
  AuthRepositoryPort,
} from '../application/ports/auth-repository.port';
import { JwtTokenPayload } from '../domain/auth-user.entity';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    configService: ConfigService,
    @Inject(AUTH_REPOSITORY_PORT)
    private readonly authRepo: AuthRepositoryPort,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey:
        configService.get<string>('JWT_SECRET') ?? 'dev-jwt-secret-change-in-prod',
    });
  }

  async validate(payload: JwtTokenPayload): Promise<AuthenticatedUser> {
    const account = await this.authRepo.findById(payload.sub);
    if (!account || account.status !== 'ACTIVE') {
      throw new UnauthorizedException('Cuenta inactiva o inexistente.');
    }

    return {
      userId: account.id,
      email: account.email,
      role: account.role,
      effectivePermissions: resolveEffectivePermissions(
        account.role,
        account.grantedPermissions,
        account.revokedPermissions,
      ),
      employeeId: account.employee?.id ?? null,
      departmentId: account.employee?.departmentId ?? null,
      managedDepartmentIds: account.managedDepartmentIds,
    };
  }
}
