export const GENDERS = ['M', 'F'] as const;
export type Gender = (typeof GENDERS)[number];

export const GENDER_LABELS: Record<Gender, string> = {
  M: 'Masculino',
  F: 'Femenino',
};
