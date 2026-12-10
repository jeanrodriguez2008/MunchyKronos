import { z } from 'zod';

export const userSchema = z.object({
  id: z.string(),
  email: z.string(),
  role: z.enum(['ADMIN', 'AREA_MANAGER', 'EMPLOYEE']),
  status: z.enum(['PENDING', 'ACTIVE', 'BLOCKED']),
  employeeId: z.string().nullable(),
  managedDepartmentIds: z.array(z.string()),
  createdAt: z.string(),
});
export type UserRow = z.infer<typeof userSchema>;

export const departmentSchema = z.object({
  id: z.string(),
  code: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  defaultDailyHours: z.number(),
  highBalanceAlertThreshold: z.number(),
  isActive: z.boolean(),
  managers: z.array(z.object({ userId: z.string(), email: z.string() })),
});
export type DepartmentRow = z.infer<typeof departmentSchema>;

export const adminEmployeeSchema = z.object({
  id: z.string(),
  employeeCode: z.string(),
  nationalId: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  departmentName: z.string(),
  positionName: z.string(),
  availableCompensatoryBalance: z.number(),
  isActive: z.boolean(),
});
export type AdminEmployeeRow = z.infer<typeof adminEmployeeSchema>;

export const auditLogSchema = z.object({
  id: z.string(),
  actorEmail: z.string(),
  actorRole: z.string(),
  action: z.string(),
  entityType: z.string(),
  entityId: z.string(),
  reason: z.string().nullable(),
  createdAt: z.string(),
});
export type AuditLogRow = z.infer<typeof auditLogSchema>;

export const createUserSchema = z.object({
  email: z.string().trim().email('Correo inválido.'),
  password: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres.'),
  role: z.enum(['ADMIN', 'AREA_MANAGER', 'EMPLOYEE']),
});

export const updateUserStatusSchema = z.object({
  status: z.enum(['PENDING', 'ACTIVE', 'BLOCKED']),
});

export const updateUserRoleSchema = z.object({
  role: z.enum(['ADMIN', 'AREA_MANAGER', 'EMPLOYEE']),
});

export const resetUserPasswordSchema = z.object({
  newPassword: z
    .string()
    .min(8, 'La contraseña debe tener al menos 8 caracteres.')
    .regex(/[A-Z]/, 'Debe incluir al menos una mayúscula.')
    .regex(/[0-9]/, 'Debe incluir al menos un número.'),
});
