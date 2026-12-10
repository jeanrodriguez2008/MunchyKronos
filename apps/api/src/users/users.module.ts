import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { USERS_REPOSITORY_PORT } from './application/ports/users-repository.port';
import { UsersService } from './application/use-cases/users.service';
import { PrismaUsersRepository } from './infrastructure/prisma-users.repository';
import {
  AuditLogsController,
  DepartmentsController,
  EmployeesController,
  PositionsController,
  UsersController,
} from './user-interface/http/users.controller';

@Module({
  imports: [AuthModule],
  controllers: [
    DepartmentsController,
    PositionsController,
    EmployeesController,
    UsersController,
    AuditLogsController,
  ],
  providers: [
    UsersService,
    {
      provide: USERS_REPOSITORY_PORT,
      useClass: PrismaUsersRepository,
    },
  ],
  exports: [UsersService, USERS_REPOSITORY_PORT],
})
export class UsersModule {}
