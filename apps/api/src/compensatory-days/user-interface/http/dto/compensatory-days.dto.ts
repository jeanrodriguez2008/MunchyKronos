import { z } from 'zod';
import {
  COMPENSATORY_RECORD_STATUSES,
  SHIFT_DURATIONS,
  WEEKEND_DAY_TYPES,
} from '../../../domain/value-objects/compensatory.vo';

export const certifyWeekendWorkSchema = z.object({
  employeeId: z.string().min(1),
  workDate: z.coerce.date(),
  dayType: z.enum(WEEKEND_DAY_TYPES),
  shiftDuration: z.enum(SHIFT_DURATIONS),
  hoursWorked: z.number().min(0.5).max(24).nullable().optional(),
  justification: z.string().min(5, 'Justificación mínima de 5 caracteres.').max(400),
});
export type CertifyWeekendWorkDto = z.infer<typeof certifyWeekendWorkSchema>;

export const voidCompensatorySchema = z.object({
  reason: z.string().min(5, 'Debe indicar el motivo de anulación.').max(400),
});
export type VoidCompensatoryDto = z.infer<typeof voidCompensatorySchema>;

export const adjustBalanceSchema = z.object({
  employeeId: z.string().min(1),
  deltaDays: z
    .number()
    .min(-30)
    .max(30)
    .refine((val) => val !== 0, 'El ajuste no puede ser 0.'),
  reason: z.string().min(5).max(400),
});
export type AdjustBalanceDto = z.infer<typeof adjustBalanceSchema>;

export const listWorkRecordsQuerySchema = z.object({
  departmentId: z.string().optional(),
  employeeId: z.string().optional(),
  locationId: z.string().optional(),
  status: z.enum(COMPENSATORY_RECORD_STATUSES).optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
});
export type ListWorkRecordsQueryDto = z.infer<typeof listWorkRecordsQuerySchema>;

export const upsertPolicySchema = z.object({
  departmentId: z.string().nullable().default(null),
  expiryDays: z.number().int().min(1).max(730).nullable(),
  allowHalfDay: z.boolean(),
  maxCarryOverDays: z.number().min(0.5).max(365).nullable().optional().default(null),
});
export type UpsertPolicyDto = z.infer<typeof upsertPolicySchema>;

export const createBlockedDateSchema = z.object({
  departmentId: z.string().nullable().default(null),
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
  reason: z.string().min(3).max(250),
});
export type CreateBlockedDateDto = z.infer<typeof createBlockedDateSchema>;

export const createHolidaySchema = z.object({
  date: z.coerce.date(),
  name: z.string().min(2).max(120),
});
export type CreateHolidayDto = z.infer<typeof createHolidaySchema>;
