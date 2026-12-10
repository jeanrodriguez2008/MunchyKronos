import { z } from 'zod';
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
});
export type CreateEmployeeDto = z.infer<typeof createEmployeeSchema>;

export const updateEmployeeSchema = z.object({
  firstName: z.string().min(2).max(80).optional(),
  lastName: z.string().min(2).max(80).optional(),
  dailyScheduledHours: z.number().min(1).max(24).optional(),
  weeklyScheduledDays: z.number().int().min(1).max(7).optional(),
  departmentId: z.string().min(1).optional(),
  positionId: z.string().min(1).optional(),
  isActive: z.boolean().optional(),
});
export type UpdateEmployeeDto = z.infer<typeof updateEmployeeSchema>;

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

export const auditLogQuerySchema = z.object({
  entityType: z.string().optional(),
  actorId: z.string().optional(),
  departmentId: z.string().optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  limit: z.coerce.number().int().min(1).max(200).optional(),
  offset: z.coerce.number().int().min(0).optional(),
});
export type AuditLogQueryDto = z.infer<typeof auditLogQuerySchema>;
