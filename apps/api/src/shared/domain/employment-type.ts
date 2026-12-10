export const EMPLOYMENT_TYPES = ['FIJO', 'CONTRATADO'] as const;
export type EmploymentType = (typeof EMPLOYMENT_TYPES)[number];

export const EMPLOYMENT_TYPE_LABELS: Record<EmploymentType, string> = {
  FIJO: 'Fijo',
  CONTRATADO: 'Contratado',
};
