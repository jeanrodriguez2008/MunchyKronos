import { z } from 'zod';
import { LEAVE_CLASSIFICATIONS } from '../../../../leaves-absences/domain/value-objects/leave.vo';

export const dashboardSummaryQuerySchema = z.object({
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  departmentId: z.string().optional(),
  locationId: z.string().optional(),
  classification: z.enum(LEAVE_CLASSIFICATIONS).optional(),
});
export type DashboardSummaryQueryDto = z.infer<typeof dashboardSummaryQuerySchema>;

export const payrollExportQuerySchema = z.object({
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  departmentId: z.string().optional(),
  locationId: z.string().optional(),
  format: z.enum(['csv', 'xlsx']).default('csv'),
});
export type PayrollExportQueryDto = z.infer<typeof payrollExportQuerySchema>;
