import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ZodValidationPipe } from '../../../shared/pipes/zod-validation.pipe';
import { AuthenticatedUser } from '../../../shared/security/authenticated-user.interface';
import { CurrentUser } from '../../../shared/security/decorators/current-user.decorator';
import { RequirePermissions } from '../../../shared/security/decorators/permissions.decorator';
import { Roles } from '../../../shared/security/decorators/roles.decorator';
import { PERMISSIONS } from '../../../shared/security/permissions.constants';
import { LeavesAbsencesService } from '../../application/use-cases/leaves-absences.service';
import {
  ListLeavesQueryDto,
  listLeavesQuerySchema,
  RegisterUnplannedAbsenceDto,
  registerUnplannedAbsenceSchema,
  ReviewLeaveDto,
  reviewLeaveSchema,
  SubmitLeaveRequestDto,
  submitLeaveRequestSchema,
  VoidLeaveDto,
  voidLeaveSchema,
} from './dto/leaves-absences.dto';

@Controller('leaves-absences')
export class LeavesAbsencesController {
  constructor(private readonly service: LeavesAbsencesService) {}

  @Get()
  @Roles('ADMIN')
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query(new ZodValidationPipe(listLeavesQuerySchema)) query: ListLeavesQueryDto,
  ) {
    return this.service.list(user, query);
  }

  @Post('requests')
  @Roles('ADMIN')
  @RequirePermissions(PERMISSIONS.LEAVE_REQUEST_OWN)
  submitRequest(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(submitLeaveRequestSchema)) dto: SubmitLeaveRequestDto,
  ) {
    return this.service.submitRequest(user, dto);
  }

  @Post('unplanned')
  @Roles('ADMIN')
  @RequirePermissions(PERMISSIONS.LEAVE_UNPLANNED_REGISTER)
  registerUnplannedAbsence(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(registerUnplannedAbsenceSchema))
    dto: RegisterUnplannedAbsenceDto,
  ) {
    return this.service.registerUnplannedAbsence(user, dto);
  }

  @Patch(':id/review')
  @Roles('ADMIN')
  review(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(reviewLeaveSchema)) dto: ReviewLeaveDto,
  ) {
    return this.service.reviewRequest(user, id, dto);
  }

  @Patch(':id/cancel')
  @Roles('ADMIN')
  cancel(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.service.cancelRequest(user, id);
  }

  @Post(':id/void')
  @Roles('ADMIN')
  @RequirePermissions(PERMISSIONS.LEAVE_VOID)
  voidRequest(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(voidLeaveSchema)) dto: VoidLeaveDto,
  ) {
    return this.service.voidRequest(user, id, dto.reason);
  }
}
