import { z } from 'zod';

export const dashboardQuerySchema = z.object({
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  departmentId: z.string().optional(),
});

export const departmentAbsenteeismSchema = z.object({
  departmentId: z.string(),
  departmentCode: z.string(),
  departmentName: z.string(),
  activeEmployees: z.number(),
  scheduledDays: z.number(),
  scheduledHours: z.number(),
  absenceDays: z.number(),
  absenceHours: z.number(),
  personalLeaveDays: z.number(),
  otherAbsenceDays: z.number(),
  compensatoryEnjoyedDays: z.number(),
  absenteeismRatePct: z.number(),
  personalLeaveSharePct: z.number(),
});

export const compensatoryLiabilityDeptSchema = z.object({
  departmentId: z.string(),
  departmentName: z.string(),
  generatedDays: z.number(),
  enjoyedDays: z.number(),
  pendingBalanceDays: z.number(),
  highAlertThresholdPerEmployee: z.number(),
  employeesAboveThreshold: z.number(),
  isHighAccumulationAlert: z.boolean(),
});

export const reasonDistributionSchema = z.object({
  reasonCategory: z.string(),
  count: z.number(),
  totalDays: z.number(),
});

export const trendBucketSchema = z.object({
  period: z.string(),
  personalLeavesDays: z.number(),
  otherAbsencesDays: z.number(),
  compensatoryUsedDays: z.number(),
  totalRequests: z.number(),
});

export const weekdayIncidenceSchema = z.object({
  weekdayIndex: z.number(),
  weekdayLabel: z.string(),
  count: z.number(),
  totalDays: z.number(),
});

export const departmentSlaSchema = z.object({
  departmentId: z.string(),
  departmentName: z.string(),
  reviewedCount: z.number(),
  pendingCount: z.number(),
  avgResponseMinutes: z.number(),
  avgResponseHours: z.number(),
});

export const payrollAlertRowSchema = z.object({
  employeeId: z.string(),
  employeeCode: z.string(),
  fullName: z.string(),
  departmentName: z.string(),
  personalLeaveCountInRange: z.number(),
  unjustifiedAbsencesInRange: z.number(),
  availableCompensatoryBalance: z.number(),
  alertReasons: z.array(z.string()),
});

export const ruleViolationDeptSchema = z.object({
  departmentId: z.string(),
  departmentName: z.string(),
  late48hCount: z.number(),
  overdue5dCount: z.number(),
  total: z.number(),
});

export const genderDemographicsSchema = z.object({
  male: z.number(),
  female: z.number(),
  total: z.number(),
  femalePct: z.number(),
});

export const anniversarySchema = z.object({
  employeeId: z.string(),
  employeeCode: z.string(),
  fullName: z.string(),
  departmentName: z.string(),
  locationName: z.string().nullable(),
  years: z.number(),
});

export const dashboardSummarySchema = z.object({
  range: z.object({ from: z.string(), to: z.string() }),
  absenteeism: z.object({
    globalRatePct: z.number(),
    totalScheduledDays: z.number(),
    totalAbsenceDays: z.number(),
    personalLeaveDays: z.number(),
    otherAbsenceDays: z.number(),
    compensatoryEnjoyedDays: z.number(),
    byDepartment: z.array(departmentAbsenteeismSchema),
  }),
  compensatoryLiability: z.object({
    totalGeneratedDays: z.number(),
    totalEnjoyedDays: z.number(),
    totalPendingBalanceDays: z.number(),
    byDepartment: z.array(compensatoryLiabilityDeptSchema),
  }),
  trendsAndReasons: z.object({
    topReasons: z.array(reasonDistributionSchema),
    monthlyTrend: z.array(trendBucketSchema),
    weekdayIncidence: z.array(weekdayIncidenceSchema),
  }),
  approvalSla: z.object({
    globalAvgMinutes: z.number(),
    globalAvgHours: z.number(),
    totalPendingRequests: z.number(),
    byDepartment: z.array(departmentSlaSchema),
  }),
  payrollAlerts: z.array(payrollAlertRowSchema),
  ruleViolations: z.object({
    byDepartment: z.array(ruleViolationDeptSchema),
    top5: z.array(ruleViolationDeptSchema),
  }),
  demographics: genderDemographicsSchema,
  anniversaries: z.array(anniversarySchema),
});

export type DashboardSummary = z.infer<typeof dashboardSummarySchema>;
