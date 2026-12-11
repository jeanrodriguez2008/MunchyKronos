export const PAYROLL_TYPES = ['CONFIDENCIAL', 'MENSUAL', 'SEMANAL'] as const;
export type PayrollType = (typeof PAYROLL_TYPES)[number];

export const PAYROLL_TYPE_LABELS: Record<PayrollType, string> = {
  CONFIDENCIAL: 'Confidencial',
  MENSUAL: 'Mensual',
  SEMANAL: 'Semanal',
};
