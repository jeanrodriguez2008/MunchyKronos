import { z } from 'zod';
import { EMPLOYMENT_TYPES } from '../../../../shared/domain/employment-type';
import { GENDERS } from '../../../../shared/domain/gender';
import { PAYROLL_TYPES } from '../../../../shared/domain/payroll-type';
import { USER_STATUSES } from '../../../../shared/domain/user-status';
import { USER_ROLES } from '../../../../shared/security/permissions.constants';

export const createDepartmentSchema = z.object({
  code: z.string().min(2).max(16),
  name: z.string().min(2).max(120),
  description: z.string().max(300).nullable().optional(),
  defaultDailyHours: z.number().min(1).max(24).optional(),
  highBalanceAlertThreshold: z.number().min(0.5).max(100).optional(),
});
export type CreateDepartmentDto = z.infer<typeof createDepartmentSchema>;

export const updateDepartmentSchema = createDepartmentSchema
  .omit({ code: true })
  .partial()
  .extend({ isActive: z.boolean().optional() });
export type UpdateDepartmentDto = z.infer<typeof updateDepartmentSchema>;

export const assignDepartmentManagerSchema = z.object({
  userId: z.string().min(1),
});
export type AssignDepartmentManagerDto = z.infer<typeof assignDepartmentManagerSchema>;

export const createPositionSchema = z.object({
  code: z.string().min(2).max(24),
  name: z.string().min(2).max(120),
  departmentId: z.string().nullable().optional(),
});
export type CreatePositionDto = z.infer<typeof createPositionSchema>;

export const updatePositionSchema = createPositionSchema
  .omit({ code: true })
  .partial()
  .extend({ isActive: z.boolean().optional() });
export type UpdatePositionDto = z.infer<typeof updatePositionSchema>;

export const createLocationSchema = z.object({
  code: z.string().min(2).max(24),
  name: z.string().min(2).max(120),
});
export type CreateLocationDto = z.infer<typeof createLocationSchema>;

export const createEmployeeSchema = z.object({
  employeeCode: z.string().min(2).max(32),
  nationalId: z.string().min(5).max(32),
  firstName: z.string().min(2).max(80),
  lastName: z.string().min(2).max(80),
  hireDate: z.coerce.date(),
  dailyScheduledHours: z.number().min(1).max(24).optional(),
  weeklyScheduledDays: z.number().int().min(1).max(7).optional(),
  departmentId: z.string().min(1),
  positionId: z.string().min(1),
  locationId: z.string().nullable().optional(),
  employmentType: z.enum(EMPLOYMENT_TYPES).optional(),
  gender: z.enum(GENDERS).nullable().optional(),
  payrollType: z.enum(PAYROLL_TYPES).nullable().optional(),
});
export type CreateEmployeeDto = z.infer<typeof createEmployeeSchema>;

export const updateEmployeeSchema = z.object({
  firstName: z.string().min(2).max(80).optional(),
  lastName: z.string().min(2).max(80).optional(),
  dailyScheduledHours: z.number().min(1).max(24).optional(),
  weeklyScheduledDays: z.number().int().min(1).max(7).optional(),
  departmentId: z.string().min(1).optional(),
  positionId: z.string().min(1).optional(),
  locationId: z.string().nullable().optional(),
  employmentType: z.enum(EMPLOYMENT_TYPES).optional(),
  gender: z.enum(GENDERS).nullable().optional(),
  payrollType: z.enum(PAYROLL_TYPES).nullable().optional(),
  isActive: z.boolean().optional(),
});
export type UpdateEmployeeDto = z.infer<typeof updateEmployeeSchema>;

export const bulkImportEmployeeSchema = z.object({
  employeeCode: z.string().min(2).max(32),
  nationalId: z.string().min(5).max(32),
  firstName: z.string().min(2).max(80),
  lastName: z.string().min(2).max(80),
  hireDate: z.coerce.date(),
  employmentType: z.enum(EMPLOYMENT_TYPES).optional(),
  gender: z.enum(GENDERS).nullable().optional(),
  payrollType: z.enum(PAYROLL_TYPES).nullable().optional(),
  departmentName: z.string().min(1),
  positionName: z.string().min(1),
  locationName: z.string().min(1),
});

export const bulkCreateEmployeesSchema = z.object({
  employees: z.array(bulkImportEmployeeSchema).min(1).max(500),
});
export type BulkCreateEmployeesDto = z.infer<typeof bulkCreateEmployeesSchema>;

export const createUserSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres.'),
  role: z.enum(USER_ROLES),
  grantedPermissions: z.array(z.string()).optional(),
  revokedPermissions: z.array(z.string()).optional(),
  employeeId: z.string().nullable().optional(),
  managedDepartmentIds: z.array(z.string()).optional(),
});
export type CreateUserDto = z.infer<typeof createUserSchema>;

export const updateUserSchema = z.object({
  role: z.enum(USER_ROLES).optional(),
  grantedPermissions: z.array(z.string()).optional(),
  revokedPermissions: z.array(z.string()).optional(),
  status: z.enum(USER_STATUSES).optional(),
  employeeId: z.string().nullable().optional(),
  managedDepartmentIds: z.array(z.string()).optional(),
  reason: z.string().max(300).optional(),
});
export type UpdateUserDto = z.infer<typeof updateUserSchema>;

export const updateUserStatusSchema = z.object({
  status: z.enum(USER_STATUSES),
  reason: z.string().max(300).optional(),
});
export type UpdateUserStatusDto = z.infer<typeof updateUserStatusSchema>;

export const resetUserPasswordSchema = z.object({
  newPassword: z
    .string()
    .min(8, 'La contraseña debe tener al menos 8 caracteres.')
    .regex(/[A-Z]/, 'Debe incluir al menos una mayúscula.')
    .regex(/[0-9]/, 'Debe incluir al menos un número.'),
});
export type ResetUserPasswordDto = z.infer<typeof resetUserPasswordSchema>;
