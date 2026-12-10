import { ValidationDomainError } from '../../../shared/domain/domain.error';

export const LEAVE_CLASSIFICATIONS = [
  'COMPENSATORIO_DISFRUTADO',
  'PERMISO_PERSONAL_REMUNERADO',
  'PERMISO_PERSONAL_NO_REMUNERADO',
  'AUSENCIA_INJUSTIFICADA',
  'REPOSO_MEDICO',
] as const;
export type LeaveClassification = (typeof LEAVE_CLASSIFICATIONS)[number];

export const LEAVE_ORIGINS = [
  'EMPLOYEE_REQUEST',
  'MANAGER_UNPLANNED_ABSENCE',
  'ADMIN_ENTRY',
] as const;
export type LeaveOrigin = (typeof LEAVE_ORIGINS)[number];

export const LEAVE_STATUSES = [
  'PENDING',
  'APPROVED',
  'REJECTED',
  'CANCELLED',
  'VOIDED',
] as const;
export type LeaveStatus = (typeof LEAVE_STATUSES)[number];

export const DURATION_TYPES = ['FULL_DAY', 'HALF_DAY', 'HOURLY'] as const;
export type DurationType = (typeof DURATION_TYPES)[number];

export const PERSONAL_REASON_CATEGORIES = [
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
export type PersonalReasonCategory = (typeof PERSONAL_REASON_CATEGORIES)[number];

export interface DurationCalculation {
  daysRequested: number;
  hoursRequested: number;
}

const TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function parseTimeToMinutes(hhmm: string): number {
  const match = TIME_REGEX.exec(hhmm);
  if (!match) {
    throw new ValidationDomainError(`Formato de hora inválido: "${hhmm}". Use HH:mm.`);
  }
  return Number(match[1]) * 60 + Number(match[2]);
}

/**
 * Calcula días y horas solicitadas según tipo de jornada y días hábiles en el rango.
 */
export function calculateLeaveDuration(params: {
  startDate: Date;
  endDate: Date;
  durationType: DurationType;
  startTime?: string | null;
  endTime?: string | null;
  dailyScheduledHours: number;
  holidayIsoDates?: Set<string>;
}): DurationCalculation {
  const startMs = params.startDate.getTime();
  const endMs = params.endDate.getTime();
  if (endMs < startMs) {
    throw new ValidationDomainError(
      'La fecha de fin no puede ser anterior a la fecha de inicio.',
    );
  }

  if (params.durationType === 'HALF_DAY') {
    if (startMs !== endMs) {
      throw new ValidationDomainError(
        'La solicitud de media jornada debe iniciar y terminar el mismo día.',
      );
    }
    return {
      daysRequested: 0.5,
      hoursRequested: roundTwo(params.dailyScheduledHours / 2),
    };
  }

  if (params.durationType === 'HOURLY') {
    if (startMs !== endMs) {
      throw new ValidationDomainError(
        'La solicitud por horas debe realizarse para una sola fecha.',
      );
    }
    if (!params.startTime || !params.endTime) {
      throw new ValidationDomainError(
        'Debe especificar hora de inicio y hora fin para permisos por horas.',
      );
    }
    const startMin = parseTimeToMinutes(params.startTime);
    const endMin = parseTimeToMinutes(params.endTime);
    if (endMin <= startMin) {
      throw new ValidationDomainError(
        'La hora de fin debe ser posterior a la hora de inicio.',
      );
    }
    const hours = roundTwo((endMin - startMin) / 60);
    if (hours > params.dailyScheduledHours) {
      throw new ValidationDomainError(
        `Las horas solicitadas (${hours}) superan la jornada diaria (${params.dailyScheduledHours}h).`,
      );
    }
    const days = roundTwo(hours / params.dailyScheduledHours);
    return { daysRequested: days, hoursRequested: hours };
  }

  // FULL_DAY: contar días laborables L-V excluyendo feriados oficiales
  let businessDays = 0;
  const cursor = new Date(startMs);
  while (cursor.getTime() <= endMs) {
    const dayOfWeek = cursor.getUTCDay();
    const iso = cursor.toISOString().slice(0, 10);
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
    const isHoliday = params.holidayIsoDates?.has(iso) ?? false;
    if (!isWeekend && !isHoliday) {
      businessDays += 1;
    }
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  if (businessDays === 0) {
    throw new ValidationDomainError(
      'El rango seleccionado no contiene días laborables ordinarios.',
    );
  }

  return {
    daysRequested: businessDays,
    hoursRequested: roundTwo(businessDays * params.dailyScheduledHours),
  };
}

function roundTwo(value: number): number {
  return Math.round(value * 100) / 100;
}
