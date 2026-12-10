export const USER_STATUSES = ['PENDING', 'ACTIVE', 'BLOCKED'] as const;
export type UserStatus = (typeof USER_STATUSES)[number];

export const USER_STATUS_LABELS: Record<UserStatus, string> = {
  PENDING: 'Pendiente de aprobación',
  ACTIVE: 'Activo',
  BLOCKED: 'Bloqueado',
};
