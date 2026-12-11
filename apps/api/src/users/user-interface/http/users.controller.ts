import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ZodValidationPipe } from '../../../shared/pipes/zod-validation.pipe';
import { AuthenticatedUser } from '../../../shared/security/authenticated-user.interface';
import { CurrentUser } from '../../../shared/security/decorators/current-user.decorator';
import { RequirePermissions } from '../../../shared/security/decorators/permissions.decorator';
import { Roles } from '../../../shared/security/decorators/roles.decorator';
import { PERMISSIONS } from '../../../shared/security/permissions.constants';
import { UsersService } from '../../application/use-cases/users.service';
import {
  AssignDepartmentManagerDto,
  assignDepartmentManagerSchema,
  BulkCreateEmployeesDto,
  bulkCreateEmployeesSchema,
  CreateDepartmentDto,
  createDepartmentSchema,
  CreateEmployeeDto,
  createEmployeeSchema,
  CreatePositionDto,
  createPositionSchema,
  CreateLocationDto,
  createLocationSchema,
  CreateUserDto,
  createUserSchema,
  UpdateDepartmentDto,
  updateDepartmentSchema,
  UpdateEmployeeDto,
  updateEmployeeSchema,
  UpdatePositionDto,
  updatePositionSchema,
  UpdateUserDto,
  updateUserSchema,
  UpdateUserStatusDto,
  updateUserStatusSchema,
  ResetUserPasswordDto,
  resetUserPasswordSchema,
} from './dto/users.dto';

@Controller('departments')
export class DepartmentsController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  list(@CurrentUser() user: AuthenticatedUser) {
    return this.usersService.listDepartments(user);
  }

  @Post()
  @Roles('ADMIN')
  @RequirePermissions(PERMISSIONS.DEPARTMENT_MANAGE)
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(createDepartmentSchema)) dto: CreateDepartmentDto,
  ) {
    return this.usersService.createDepartment(user, dto);
  }

  @Patch(':id')
  @Roles('ADMIN')
  @RequirePermissions(PERMISSIONS.DEPARTMENT_MANAGE)
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateDepartmentSchema)) dto: UpdateDepartmentDto,
  ) {
    return this.usersService.updateDepartment(user, id, dto);
  }

  @Delete(':id')
  @Roles('ADMIN')
  @RequirePermissions(PERMISSIONS.DEPARTMENT_MANAGE)
  remove(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.usersService.deleteDepartment(user, id);
  }

  @Post(':id/managers')
  @Roles('ADMIN')
  @RequirePermissions(PERMISSIONS.DEPARTMENT_MANAGE)
  @HttpCode(HttpStatus.NO_CONTENT)
  async assignManager(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') departmentId: string,
    @Body(new ZodValidationPipe(assignDepartmentManagerSchema))
    dto: AssignDepartmentManagerDto,
  ) {
    await this.usersService.assignManager(user, departmentId, dto.userId);
  }

  @Delete(':id/managers/:userId')
  @Roles('ADMIN')
  @RequirePermissions(PERMISSIONS.DEPARTMENT_MANAGE)
  @HttpCode(HttpStatus.NO_CONTENT)
  async removeManager(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') departmentId: string,
    @Param('userId') userId: string,
  ) {
    await this.usersService.removeManager(user, departmentId, userId);
  }
}

@Controller('positions')
export class PositionsController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  list() {
    return this.usersService.listPositions();
  }

  @Post()
  @Roles('ADMIN')
  @RequirePermissions(PERMISSIONS.POSITION_MANAGE)
  create(@Body(new ZodValidationPipe(createPositionSchema)) dto: CreatePositionDto) {
    return this.usersService.createPosition(dto);
  }

  @Patch(':id')
  @Roles('ADMIN')
  @RequirePermissions(PERMISSIONS.POSITION_MANAGE)
  update(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updatePositionSchema)) dto: UpdatePositionDto,
  ) {
    return this.usersService.updatePosition(id, dto);
  }
}

@Controller('locations')
export class LocationsController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  list() {
    return this.usersService.listLocations();
  }

  @Post()
  @Roles('ADMIN')
  @RequirePermissions(PERMISSIONS.EMPLOYEE_MANAGE)
  create(@Body(new ZodValidationPipe(createLocationSchema)) dto: CreateLocationDto) {
    return this.usersService.createLocation(dto);
  }
}

@Controller('employees')
export class EmployeesController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query('departmentId') departmentId?: string,
    @Query('onlyActive') onlyActive?: string,
  ) {
    return this.usersService.listEmployees(user, {
      departmentId,
      onlyActive: onlyActive === undefined ? undefined : onlyActive === 'true',
    });
  }

  @Get('options')
  listOptions(
    @CurrentUser() user: AuthenticatedUser,
    @Query('departmentId') departmentId?: string,
    @Query('onlyActive') onlyActive?: string,
  ) {
    return this.usersService.listEmployeeOptions(user, {
      departmentId,
      onlyActive: onlyActive === undefined ? undefined : onlyActive === 'true',
    });
  }

  @Get('paged')
  @Roles('ADMIN')
  listPaged(
    @CurrentUser() user: AuthenticatedUser,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
    @Query('onlyActive') onlyActive?: string,
  ) {
    return this.usersService.listEmployeesPage(user, {
      page: page ? Number(page) : undefined,
      pageSize: pageSize ? Number(pageSize) : undefined,
      onlyActive: onlyActive === undefined ? undefined : onlyActive === 'true',
    });
  }

  @Get(':id')
  getById(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.usersService.getEmployeeById(user, id);
  }

  @Post()
  @Roles('ADMIN')
  @RequirePermissions(PERMISSIONS.EMPLOYEE_MANAGE)
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(createEmployeeSchema)) dto: CreateEmployeeDto,
  ) {
    return this.usersService.createEmployee(user, dto);
  }

  @Patch(':id')
  @Roles('ADMIN')
  @RequirePermissions(PERMISSIONS.EMPLOYEE_MANAGE)
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateEmployeeSchema)) dto: UpdateEmployeeDto,
  ) {
    return this.usersService.updateEmployee(user, id, dto);
  }

  @Delete(':id')
  @Roles('ADMIN')
  @RequirePermissions(PERMISSIONS.EMPLOYEE_MANAGE)
  remove(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.usersService.deleteEmployee(user, id);
  }

  @Post('bulk')
  @Roles('ADMIN')
  @RequirePermissions(PERMISSIONS.EMPLOYEE_MANAGE)
  bulkCreate(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(bulkCreateEmployeesSchema)) dto: BulkCreateEmployeesDto,
  ) {
    return this.usersService.bulkCreateEmployees(user, dto.employees);
  }
}

@Controller('users')
@Roles('ADMIN')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.USER_MANAGE)
  list() {
    return this.usersService.listUsers();
  }

  @Post()
  @RequirePermissions(PERMISSIONS.USER_MANAGE)
  create(
    @CurrentUser() actor: AuthenticatedUser,
    @Body(new ZodValidationPipe(createUserSchema)) dto: CreateUserDto,
  ) {
    return this.usersService.createUser(actor, dto);
  }

  @Patch(':id')
  @RequirePermissions(PERMISSIONS.USER_MANAGE)
  update(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateUserSchema)) dto: UpdateUserDto,
  ) {
    return this.usersService.updateUser(actor, id, dto);
  }

  @Patch(':id/status')
  @RequirePermissions(PERMISSIONS.USER_MANAGE)
  updateStatus(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateUserStatusSchema)) dto: UpdateUserStatusDto,
  ) {
    return this.usersService.setUserStatus(actor, id, dto.status, dto.reason);
  }

  @Post(':id/reset-password')
  @RequirePermissions(PERMISSIONS.USER_MANAGE)
  resetPassword(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(resetUserPasswordSchema)) dto: ResetUserPasswordDto,
  ) {
    return this.usersService.resetUserPassword(actor, id, dto.newPassword);
  }

  @Delete(':id')
  @RequirePermissions(PERMISSIONS.USER_MANAGE)
  delete(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id') id: string,
  ) {
    return this.usersService.deleteUser(actor, id);
  }
}

