import { AuthAccount } from '../../domain/auth-user.entity';

export const AUTH_REPOSITORY_PORT = Symbol('AUTH_REPOSITORY_PORT');

export interface AuthRepositoryPort {
  findByEmail(email: string): Promise<AuthAccount | null>;
  findById(userId: string): Promise<AuthAccount | null>;
  updateSessionTokens(
    userId: string,
    refreshTokenHash: string | null,
    lastLoginAt?: Date,
  ): Promise<void>;
}
