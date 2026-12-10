import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { AuthModule } from './auth/auth.module';
import { CompensatoryDaysModule } from './compensatory-days/compensatory-days.module';
import { DashboardKpisModule } from './dashboard-kpis/dashboard-kpis.module';
import { HealthModule } from './health/health.module';
import { LeavesAbsencesModule } from './leaves-absences/leaves-absences.module';
import { NotificationsModule } from './notifications/notifications.module';
import { DomainExceptionFilter } from './shared/filters/domain-exception.filter';
import { PrismaExceptionFilter } from './shared/filters/prisma-exception.filter';
import { JwtAuthGuard } from './shared/security/guards/jwt-auth.guard';
import { PermissionsGuard } from './shared/security/guards/permissions.guard';
import { RolesGuard } from './shared/security/guards/roles.guard';
import { SharedModule } from './shared/shared.module';
import { UsersModule } from './users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '.env.local'],
    }),
    SharedModule,
    HealthModule,
    AuthModule,
    UsersModule,
    NotificationsModule,
    CompensatoryDaysModule,
    LeavesAbsencesModule,
    DashboardKpisModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
    {
      provide: APP_GUARD,
      useClass: PermissionsGuard,
    },
    {
      provide: APP_FILTER,
      useClass: PrismaExceptionFilter,
    },
    {
      provide: APP_FILTER,
      useClass: DomainExceptionFilter,
    },
  ],
})
export class AppModule {}
