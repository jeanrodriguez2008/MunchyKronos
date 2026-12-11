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

export const positionSchema = z.object({
  id: z.string(),
  code: z.string(),
  name: z.string(),
  departmentId: z.string().nullable(),
});
export type PositionRow = z.infer<typeof positionSchema>;

export const locationSchema = z.object({
  id: z.string(),
  code: z.string(),
  name: z.string(),
});
export type LocationRow = z.infer<typeof locationSchema>;

export const adminEmployeeSchema = z.object({
  id: z.string(),
  employeeCode: z.string(),
  nationalId: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  hireDate: z.string(),
  departmentId: z.string(),
  departmentName: z.string(),
  positionId: z.string(),
  positionName: z.string(),
  locationId: z.string().nullable(),
  locationName: z.string().nullable(),
  employmentType: z.enum(['FIJO', 'CONTRATADO']),
  gender: z.enum(['M', 'F']).nullable(),
  payrollType: z.enum(['CONFIDENCIAL', 'MENSUAL', 'SEMANAL']).nullable(),
  yearsOfService: z.number(),
  monthsOfService: z.number(),
  availableCompensatoryBalance: z.number(),
  isActive: z.boolean(),
});
export type AdminEmployeeRow = z.infer<typeof adminEmployeeSchema>;

export const departmentFormSchema = z.object({
  code: z.string().min(2, 'Código de al menos 2 caracteres.').max(16),
  name: z.string().min(2, 'Nombre de al menos 2 caracteres.').max(120),
  description: z.string().max(300).optional(),
  defaultDailyHours: z.coerce.number().min(1).max(24).optional(),
  highBalanceAlertThreshold: z.coerce.number().min(0.5).max(100).optional(),
});

export const employeeFormSchema = z.object({
  employeeCode: z.string().min(2, 'Código de al menos 2 caracteres.').max(32),
  nationalId: z.string().min(5, 'Cédula inválida.').max(32),
  firstName: z.string().min(2, 'Nombre de al menos 2 caracteres.').max(80),
  lastName: z.string().min(2, 'Apellido de al menos 2 caracteres.').max(80),
  hireDate: z.string().min(1, 'Selecciona la fecha de contratación.'),
  departmentId: z.string().min(1, 'Selecciona el departamento.'),
  positionId: z.string().min(1, 'Selecciona el cargo.'),
  locationId: z.string().nullable().optional(),
  employmentType: z.enum(['FIJO', 'CONTRATADO']),
  gender: z.enum(['M', 'F']).nullable().optional(),
  payrollType: z.enum(['CONFIDENCIAL', 'MENSUAL', 'SEMANAL']).nullable().optional(),
});

export const bulkEmployeeSchema = z.object({
  employeeCode: z.string().min(2).max(32),
  nationalId: z.string().min(5).max(32),
  firstName: z.string().min(2).max(80),
  lastName: z.string().min(2).max(80),
  hireDate: z.string().min(1),
  employmentType: z.enum(['FIJO', 'CONTRATADO']),
  gender: z.enum(['M', 'F']).nullable().optional(),
  payrollType: z.enum(['CONFIDENCIAL', 'MENSUAL', 'SEMANAL']).nullable().optional(),
  departmentName: z.string().min(1),
  positionName: z.string().min(1),
  locationName: z.string().min(1),
});
export type BulkEmployee = z.infer<typeof bulkEmployeeSchema>;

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
