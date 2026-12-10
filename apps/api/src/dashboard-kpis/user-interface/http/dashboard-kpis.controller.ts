import { Controller, Get, Query, Res } from '@nestjs/common';
import { Response } from 'express';
import { ZodValidationPipe } from '../../../shared/pipes/zod-validation.pipe';
import { AuthenticatedUser } from '../../../shared/security/authenticated-user.interface';
import { CurrentUser } from '../../../shared/security/decorators/current-user.decorator';
import { RequirePermissions } from '../../../shared/security/decorators/permissions.decorator';
import { Roles } from '../../../shared/security/decorators/roles.decorator';
import { PERMISSIONS } from '../../../shared/security/permissions.constants';
import { DashboardKpisService } from '../../application/use-cases/dashboard-kpis.service';
import {
  DashboardSummaryQueryDto,
  dashboardSummaryQuerySchema,
  PayrollExportQueryDto,
  payrollExportQuerySchema,
} from './dto/dashboard-kpis.dto';

@Controller('dashboard-kpis')
export class DashboardKpisController {
  constructor(private readonly service: DashboardKpisService) {}

  @Get('summary')
  @Roles('ADMIN', 'AREA_MANAGER')
  getSummary(
    @CurrentUser() user: AuthenticatedUser,
    @Query(new ZodValidationPipe(dashboardSummaryQuerySchema))
    query: DashboardSummaryQueryDto,
  ) {
    return this.service.getSummary(user, query);
  }

  @Get('export')
  @Roles('ADMIN')
  @RequirePermissions(PERMISSIONS.PAYROLL_EXPORT)
  async exportReport(
    @CurrentUser() user: AuthenticatedUser,
    @Query(new ZodValidationPipe(payrollExportQuerySchema))
    query: PayrollExportQueryDto,
    @Res() res: Response,
  ) {
    const file = await this.service.exportPayrollReport(user, query);
    res.setHeader('Content-Type', file.contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${file.filename}"`);
    res.send(file.buffer);
  }
}
