import { Global, Module } from '@nestjs/common';
import { PrismaModule } from './prisma/prisma.module';
import { JwtAuthGuard } from './security/guards/jwt-auth.guard';
import { PermissionsGuard } from './security/guards/permissions.guard';
import { RolesGuard } from './security/guards/roles.guard';

@Global()
@Module({
  imports: [PrismaModule],
  providers: [JwtAuthGuard, RolesGuard, PermissionsGuard],
  exports: [JwtAuthGuard, RolesGuard, PermissionsGuard],
})
export class SharedModule {}
