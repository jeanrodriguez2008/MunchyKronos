import { z } from 'zod';

export const DAY_TYPES = ['SATURDAY', 'SUNDAY', 'HOLIDAY'] as const;
export const SHIFT_DURATIONS = ['FULL_DAY', 'HALF_DAY'] as const;
export const RECORD_STATUSES = ['CERTIFIED', 'VOIDED'] as const;

export const workRecordSchema = z.object({
  id: z.string(),
  employeeId: z.string(),
  departmentId: z.string(),
  workDate: z.string(),
  dayType: z.enum(DAY_TYPES),
  shiftDuration: z.enum(SHIFT_DURATIONS),
  daysGenerated: z.number(),
  daysRemaining: z.number(),
  hoursWorked: z.number().nullable(),
  justification: z.string(),
  status: z.enum(RECORD_STATUSES),
  expiresAt: z.string().nullable(),
  certifiedAt: z.string(),
  voidedAt: z.string().nullable(),
  voidReason: z.string().nullable(),
  employeeName: z.string().optional(),
  departmentName: z.string().optional(),
});

export const balanceSchema = z.object({
  employeeId: z.string(),
  totalEarned: z.number(),
  totalUsed: z.number(),
  totalExpired: z.number(),
  totalVoided: z.number(),
  availableBalance: z.number(),
  version: z.number(),
  updatedAt: z.string(),
});

export const ledgerEntrySchema = z.object({
  id: z.string(),
  employeeId: z.string(),
  entryType: z.string(),
  amount: z.number(),
  balanceAfter: z.number(),
  notes: z.string(),
  createdAt: z.string(),
});

export const balanceWithLedgerSchema = z.object({
  balance: balanceSchema,
  ledger: z.array(ledgerEntrySchema),
});

export const employeeSchema = z.object({
  id: z.string(),
  employeeCode: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  departmentId: z.string(),
  departmentName: z.string().optional(),
});

export const certifySchema = z.object({
  employeeId: z.string().min(1, 'Selecciona un trabajador.'),
  workDate: z.string().min(1, 'Selecciona la fecha.'),
  dayType: z.enum(DAY_TYPES),
  shiftDuration: z.enum(SHIFT_DURATIONS),
  hoursWorked: z
    .string()
    .optional()
    .transform((v) => (v && v.trim() !== '' ? Number(v) : null)),
  justification: z.string().min(5, 'Justificación mínima de 5 caracteres.').max(400),
});

export const departmentWorkerSchema = z.object({
  employeeId: z.string(),
  employeeCode: z.string(),
  fullName: z.string(),
  totalEarned: z.number(),
  totalUsed: z.number(),
  availableBalance: z.number(),
  hasOverdue: z.boolean(),
});

export const departmentSummarySchema = z.object({
  totalGenerated: z.number(),
  totalUsed: z.number(),
  totalAvailable: z.number(),
  pendingEnjoymentCount: z.number(),
  overdueCount: z.number(),
  workers: z.array(departmentWorkerSchema),
});
export type DepartmentSummary = z.infer<typeof departmentSummarySchema>;

export const voidSchema = z.object({
  reason: z.string().min(5, 'Motivo mínimo de 5 caracteres.').max(400),
});

export type WorkRecord = z.infer<typeof workRecordSchema>;
export type Balance = z.infer<typeof balanceSchema>;
export type Employee = z.infer<typeof employeeSchema>;
