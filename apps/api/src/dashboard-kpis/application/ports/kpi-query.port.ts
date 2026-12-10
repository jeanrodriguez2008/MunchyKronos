import { LeaveClassification } from '../../../leaves-absences/domain/value-objects/leave.vo';

export const KPI_QUERY_PORT = Symbol('KPI_QUERY_PORT');

export interface KpiFilter {
  from: Date;
  to: Date;
  departmentIds?: string[];
  departmentId?: string;
  classification?: LeaveClassification;
}

export interface DepartmentAbsenteeismKpi {
  departmentId: string;
  departmentCode: string;
  departmentName: string;
  activeEmployees: number;
  scheduledDays: number;
  scheduledHours: number;
  absenceDays: number;
  absenceHours: number;
  personalLeaveDays: number;
  otherAbsenceDays: number;
  compensatoryEnjoyedDays: number;
  absenteeismRatePct: number;
  personalLeaveSharePct: number;
}

export interface CompensatoryLiabilityDeptKpi {
  departmentId: string;
  departmentName: string;
  generatedDays: number;
  enjoyedDays: number;
  pendingBalanceDays: number;
  highAlertThresholdPerEmployee: number;
  employeesAboveThreshold: number;
  isHighAccumulationAlert: boolean;
}

export interface ReasonDistributionItem {
  reasonCategory: string;
  count: number;
  totalDays: number;
}

export interface TrendBucketItem {
  period: string;
  personalLeavesDays: number;
  otherAbsencesDays: number;
  compensatoryUsedDays: number;
  totalRequests: number;
}

export interface WeekdayIncidenceItem {
  weekdayIndex: number; // 1 = Lunes .. 5 = Viernes
  weekdayLabel: string;
  count: number;
  totalDays: number;
}

export interface DepartmentSlaItem {
  departmentId: string;
  departmentName: string;
  reviewedCount: number;
  pendingCount: number;
  avgResponseMinutes: number;
  avgResponseHours: number;
}

export interface PayrollAlertRow {
  employeeId: string;
  employeeCode: string;
  fullName: string;
  departmentName: string;
  personalLeaveCountInRange: number;
  unjustifiedAbsencesInRange: number;
  availableCompensatoryBalance: number;
  alertReasons: string[];
}

export interface DashboardKpiSummary {
  range: { from: string; to: string };
  absenteeism: {
    globalRatePct: number;
    totalScheduledDays: number;
    totalAbsenceDays: number;
    personalLeaveDays: number;
    otherAbsenceDays: number;
    compensatoryEnjoyedDays: number;
    byDepartment: DepartmentAbsenteeismKpi[];
  };
  compensatoryLiability: {
    totalGeneratedDays: number;
    totalEnjoyedDays: number;
    totalPendingBalanceDays: number;
    byDepartment: CompensatoryLiabilityDeptKpi[];
  };
  trendsAndReasons: {
    topReasons: ReasonDistributionItem[];
    monthlyTrend: TrendBucketItem[];
    weekdayIncidence: WeekdayIncidenceItem[];
  };
  approvalSla: {
    globalAvgMinutes: number;
    globalAvgHours: number;
    totalPendingRequests: number;
    byDepartment: DepartmentSlaItem[];
  };
  payrollAlerts: PayrollAlertRow[];
  ruleViolations: {
    byDepartment: RuleViolationDeptItem[];
    top5: RuleViolationDeptItem[];
  };
}

export interface RuleViolationDeptItem {
  departmentId: string;
  departmentName: string;
  late48hCount: number;
  overdue5dCount: number;
  total: number;
}

export interface PayrollExportRow {
  employeeCode: string;
  nationalId: string;
  fullName: string;
  departmentName: string;
  positionName: string;
  compensatoryAvailableBalance: number;
  compensatoryEarnedInPeriod: number;
  compensatoryEnjoyedDays: number;
  personalPaidDays: number;
  personalUnpaidDays: number;
  unjustifiedAbsenceDays: number;
  medicalLeaveDays: number;
  totalAbsenceDays: number;
}

export interface KpiQueryPort {
  getDashboardSummary(filter: KpiFilter): Promise<DashboardKpiSummary>;
  getPayrollExportRows(filter: KpiFilter): Promise<PayrollExportRow[]>;
}
