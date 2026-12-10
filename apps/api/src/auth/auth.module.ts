import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { AUTH_REPOSITORY_PORT } from './application/ports/auth-repository.port';
import { PASSWORD_HASHER_PORT } from './application/ports/password-hasher.port';
import { AuthService } from './application/use-cases/auth.service';
import { BcryptPasswordHasherAdapter } from './infrastructure/bcrypt-password-hasher.adapter';
import { JwtStrategy } from './infrastructure/jwt.strategy';
import { PrismaAuthRepository } from './infrastructure/prisma-auth.repository';
import { AuthController } from './user-interface/http/auth.controller';

@Module({
  imports: [
    ConfigModule,
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.register({}),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    JwtStrategy,
    {
      provide: AUTH_REPOSITORY_PORT,
      useClass: PrismaAuthRepository,
    },
    {
      provide: PASSWORD_HASHER_PORT,
      useClass: BcryptPasswordHasherAdapter,
    },
  ],
  exports: [AuthService, PASSWORD_HASHER_PORT],
})
export class AuthModule {}
