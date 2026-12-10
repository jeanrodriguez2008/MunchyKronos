import { z } from 'zod';

export const LEAVE_CLASSIFICATIONS = [
  'COMPENSATORIO_DISFRUTADO',
  'PERMISO_PERSONAL_REMUNERADO',
  'PERMISO_PERSONAL_NO_REMUNERADO',
  'AUSENCIA_INJUSTIFICADA',
  'REPOSO_MEDICO',
] as const;

export const LEAVE_STATUSES = ['PENDING', 'APPROVED', 'REJECTED', 'CANCELLED', 'VOIDED'] as const;

export const DURATION_TYPES = ['FULL_DAY', 'HALF_DAY', 'HOURLY'] as const;

export const REASON_CATEGORIES = [
  'DISFRUTE_COMPENSATORIO',
  'DILIGENCIA_BANCARIA',
  'TRAMITE_LEGAL',
  'CITA_MEDICA',
  'ASUNTO_FAMILIAR',
  'ESTUDIOS',
  'INASISTENCIA_SIN_AVISO',
  'REPOSO_MEDICO',
  'OTRO',
] as const;

export const leaveSchema = z.object({
  id: z.string(),
  employeeId: z.string(),
  departmentId: z.string(),
  classification: z.enum(LEAVE_CLASSIFICATIONS),
  origin: z.string(),
  status: z.enum(LEAVE_STATUSES),
  startDate: z.string(),
  endDate: z.string(),
  durationType: z.enum(DURATION_TYPES),
  startTime: z.string().nullable(),
  endTime: z.string().nullable(),
  daysRequested: z.number(),
  hoursRequested: z.number(),
  reasonCategory: z.enum(REASON_CATEGORIES),
  reasonDetail: z.string(),
  submittedAt: z.string(),
  reviewedAt: z.string().nullable(),
  reviewComment: z.string().nullable(),
  responseMinutes: z.number().nullable(),
  overrideReason: z.string().nullable(),
  employeeName: z.string().optional(),
  departmentName: z.string().optional(),
});

export const submitLeaveSchema = z.object({
  employeeId: z.string().optional(),
  classification: z.enum([
    'COMPENSATORIO_DISFRUTADO',
    'PERMISO_PERSONAL_REMUNERADO',
    'PERMISO_PERSONAL_NO_REMUNERADO',
  ]),
  startDate: z.string().min(1, 'Selecciona la fecha de inicio.'),
  endDate: z.string().min(1, 'Selecciona la fecha de fin.'),
  durationType: z.enum(DURATION_TYPES),
  startTime: z.string().optional(),
  endTime: z.string().optional(),
  reasonCategory: z.enum(REASON_CATEGORIES),
  reasonDetail: z.string().min(5, 'Detalle el motivo (mín. 5 caracteres).').max(500),
  overrideReason: z.string().max(400).optional(),
});

export const reviewSchema = z.object({
  decision: z.enum(['APPROVED', 'REJECTED']),
  reviewComment: z.string().optional(),
});

export const unplannedSchema = z.object({
  employeeId: z.string().min(1, 'Selecciona un trabajador.'),
  classification: z.enum(['AUSENCIA_INJUSTIFICADA', 'REPOSO_MEDICO']),
  startDate: z.string().min(1, 'Selecciona la fecha de inicio.'),
  endDate: z.string().min(1, 'Selecciona la fecha de fin.'),
  durationType: z.enum(DURATION_TYPES),
  reasonCategory: z.enum(REASON_CATEGORIES),
  reasonDetail: z.string().min(5, 'Detalle el motivo (mín. 5 caracteres).').max(500),
});

export type Leave = z.infer<typeof leaveSchema>;
