import { AuthAccount } from '../../domain/auth-user.entity';
import { UserStatus } from '../../../shared/domain/user-status';

export const AUTH_REPOSITORY_PORT = Symbol('AUTH_REPOSITORY_PORT');

export interface AuthRepositoryPort {
  findByEmail(email: string): Promise<AuthAccount | null>;
  findById(userId: string): Promise<AuthAccount | null>;
  updateSessionTokens(
    userId: string,
    refreshTokenHash: string | null,
    lastLoginAt?: Date,
  ): Promise<void>;
  createAccount(input: {
    email: string;
    passwordHash: string;
    status: UserStatus;
    securityQuestion: string;
    securityAnswerHash: string;
  }): Promise<AuthAccount>;
  emailExists(email: string): Promise<boolean>;
  getSecurityQuestion(email: string): Promise<string | null>;
  setResetPasswordToken(
    userId: string,
    tokenHash: string | null,
    expiresAt: Date | null,
  ): Promise<void>;
  findByResetPasswordToken(tokenHash: string): Promise<AuthAccount | null>;
  updatePassword(userId: string, passwordHash: string): Promise<void>;
}
