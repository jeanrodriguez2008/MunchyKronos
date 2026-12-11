import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ZodValidationPipe } from '../../../shared/pipes/zod-validation.pipe';
import { AuthenticatedUser } from '../../../shared/security/authenticated-user.interface';
import { CurrentUser } from '../../../shared/security/decorators/current-user.decorator';
import { RequirePermissions } from '../../../shared/security/decorators/permissions.decorator';
import { Roles } from '../../../shared/security/decorators/roles.decorator';
import { PERMISSIONS } from '../../../shared/security/permissions.constants';
import { CompensatoryDaysService } from '../../application/use-cases/compensatory-days.service';
import {
  AdjustBalanceDto,
  adjustBalanceSchema,
  CertifyWeekendWorkDto,
  certifyWeekendWorkSchema,
  CreateBlockedDateDto,
  createBlockedDateSchema,
  CreateHolidayDto,
  createHolidaySchema,
  ListWorkRecordsQueryDto,
  listWorkRecordsQuerySchema,
  UpsertPolicyDto,
  upsertPolicySchema,
  VoidCompensatoryDto,
  voidCompensatorySchema,
} from './dto/compensatory-days.dto';

@Controller('compensatory-days')
export class CompensatoryDaysController {
  constructor(private readonly service: CompensatoryDaysService) {}

  @Get('balance/:employeeId')
  getBalance(
    @CurrentUser() user: AuthenticatedUser,
    @Param('employeeId') employeeId: string,
  ) {
    return this.service.getBalance(user, employeeId);
  }

  @Get('department-summary')
  @Roles('ADMIN', 'AREA_MANAGER')
  getDepartmentSummary(
    @CurrentUser() user: AuthenticatedUser,
    @Query('locationId') locationId?: string,
    @Query('countsOnly') countsOnly?: string,
    @Query('workersLimit') workersLimit?: string,
  ) {
    const limit = workersLimit ? Number(workersLimit) : undefined;
    return this.service.getDepartmentSummary(
      user,
      locationId,
      countsOnly === 'true',
      Number.isFinite(limit) && (limit as number) > 0 ? limit : undefined,
    );
  }

  @Get('records')
  listRecords(
    @CurrentUser() user: AuthenticatedUser,
    @Query(new ZodValidationPipe(listWorkRecordsQuerySchema))
    query: ListWorkRecordsQueryDto,
  ) {
    return this.service.listRecords(user, query);
  }

  @Post('records')
  @Roles('ADMIN', 'AREA_MANAGER')
  @RequirePermissions(PERMISSIONS.COMPENSATORY_CERTIFY)
  certifyWeekendWork(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(certifyWeekendWorkSchema))
    dto: CertifyWeekendWorkDto,
  ) {
    return this.service.certifyWeekendWork(user, dto);
  }

  @Post('records/:id/void')
  @Roles('ADMIN')
  @RequirePermissions(PERMISSIONS.COMPENSATORY_VOID)
  voidWorkRecord(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(voidCompensatorySchema)) dto: VoidCompensatoryDto,
  ) {
    return this.service.voidWorkRecord(user, id, dto.reason);
  }

  @Post('adjustments')
  @Roles('ADMIN')
  @RequirePermissions(PERMISSIONS.COMPENSATORY_ADJUST)
  adjustBalance(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(adjustBalanceSchema)) dto: AdjustBalanceDto,
  ) {
    return this.service.adjustBalance(user, dto);
  }

  @Get('policies')
  listPolicies() {
    return this.service.listPolicies();
  }

  @Put('policies')
  @Roles('ADMIN')
  @RequirePermissions(PERMISSIONS.COMPENSATORY_POLICY_MANAGE)
  upsertPolicy(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(upsertPolicySchema)) dto: UpsertPolicyDto,
  ) {
    return this.service.upsertPolicy(user, dto);
  }

  @Get('blocked-dates')
  listBlockedDates(@Query('departmentId') departmentId?: string) {
    return this.service.listBlockedDates(departmentId);
  }

  @Post('blocked-dates')
  @Roles('ADMIN', 'AREA_MANAGER')
  createBlockedDate(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(createBlockedDateSchema)) dto: CreateBlockedDateDto,
  ) {
    return this.service.createBlockedDate(user, dto);
  }

  @Delete('blocked-dates/:id')
  @Roles('ADMIN', 'AREA_MANAGER')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteBlockedDate(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ) {
    await this.service.deleteBlockedDate(user, id);
  }

  @Get('holidays')
  listHolidays() {
    return this.service.listHolidays();
  }

  @Post('holidays')
  @Roles('ADMIN')
  createHoliday(@Body(new ZodValidationPipe(createHolidaySchema)) dto: CreateHolidayDto) {
    return this.service.createHoliday(dto.date, dto.name);
  }

  @Delete('holidays/:id')
  @Roles('ADMIN')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteHoliday(@Param('id') id: string) {
    await this.service.deleteHoliday(id);
  }
}
