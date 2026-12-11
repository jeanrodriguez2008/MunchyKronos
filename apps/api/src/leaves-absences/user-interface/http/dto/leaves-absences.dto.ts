import { z } from 'zod';
import {
  DURATION_TYPES,
  LEAVE_CLASSIFICATIONS,
  LEAVE_STATUSES,
  PERSONAL_REASON_CATEGORIES,
} from '../../../domain/value-objects/leave.vo';

export const submitLeaveRequestSchema = z.object({
  employeeId: z.string().min(1).optional(),
  classification: z.enum([
    'COMPENSATORIO_DISFRUTADO',
    'PERMISO_PERSONAL_REMUNERADO',
    'PERMISO_PERSONAL_NO_REMUNERADO',
  ]),
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
  durationType: z.enum(DURATION_TYPES),
  startTime: z.string().nullable().optional(),
  endTime: z.string().nullable().optional(),
  reasonCategory: z.enum(PERSONAL_REASON_CATEGORIES),
  reasonDetail: z.string().min(5, 'El motivo detallado debe tener al menos 5 caracteres.').max(500),
  attachmentUrl: z.string().url().nullable().optional(),
  attachmentName: z.string().max(150).nullable().optional(),
  overrideReason: z.string().max(400).nullable().optional(),
});
export type SubmitLeaveRequestDto = z.infer<typeof submitLeaveRequestSchema>;

export const registerUnplannedAbsenceSchema = z.object({
  employeeId: z.string().min(1),
  classification: z.enum(['AUSENCIA_INJUSTIFICADA', 'REPOSO_MEDICO']),
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
  durationType: z.enum(DURATION_TYPES),
  startTime: z.string().nullable().optional(),
  endTime: z.string().nullable().optional(),
  reasonCategory: z.enum(PERSONAL_REASON_CATEGORIES),
  reasonDetail: z.string().min(5).max(500),
  attachmentUrl: z.string().url().nullable().optional(),
  attachmentName: z.string().max(150).nullable().optional(),
});
export type RegisterUnplannedAbsenceDto = z.infer<typeof registerUnplannedAbsenceSchema>;

export const reviewLeaveSchema = z.object({
  decision: z.enum(['APPROVED', 'REJECTED']),
  reviewComment: z.string().max(400).optional(),
});
export type ReviewLeaveDto = z.infer<typeof reviewLeaveSchema>;

export const voidLeaveSchema = z.object({
  reason: z.string().min(5, 'Motivo de anulación obligatorio.').max(400),
});
export type VoidLeaveDto = z.infer<typeof voidLeaveSchema>;

export const listLeavesQuerySchema = z.object({
  departmentId: z.string().optional(),
  employeeId: z.string().optional(),
  locationId: z.string().optional(),
  status: z.enum(LEAVE_STATUSES).optional(),
  classification: z.enum(LEAVE_CLASSIFICATIONS).optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
});
export type ListLeavesQueryDto = z.infer<typeof listLeavesQuerySchema>;
