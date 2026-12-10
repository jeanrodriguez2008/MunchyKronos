import { ValidationDomainError } from '../../../shared/domain/domain.error';

export const WEEKEND_DAY_TYPES = ['SATURDAY', 'SUNDAY', 'HOLIDAY'] as const;
export type WeekendDayType = (typeof WEEKEND_DAY_TYPES)[number];

export const SHIFT_DURATIONS = ['FULL_DAY', 'HALF_DAY'] as const;
export type ShiftDuration = (typeof SHIFT_DURATIONS)[number];

export const COMPENSATORY_RECORD_STATUSES = ['CERTIFIED', 'VOIDED'] as const;
export type CompensatoryRecordStatus = (typeof COMPENSATORY_RECORD_STATUSES)[number];

export const LEDGER_ENTRY_TYPES = [
  'CREDIT_WEEKEND_WORK',
  'DEBIT_LEAVE_USAGE',
  'REVERSAL_VOID',
  'EXPIRATION',
  'ADMIN_ADJUSTMENT',
] as const;
export type LedgerEntryType = (typeof LEDGER_ENTRY_TYPES)[number];

export function shiftDurationToDays(duration: ShiftDuration): number {
  return duration === 'FULL_DAY' ? 1.0 : 0.5;
}

/**
 * Valida que la fecha de trabajo coincida con el tipo de día declarado (sábado, domingo o feriado).
 * Usa UTC para evitar desfases de zona horaria en columnas @db.Date.
 */
export function validateWeekendOrHolidayDate(
  workDate: Date,
  dayType: WeekendDayType,
  isOfficialHoliday: boolean,
): void {
  const utcDay = workDate.getUTCDay(); // 0 = Domingo, 6 = Sábado

  if (dayType === 'SATURDAY' && utcDay !== 6) {
    throw new ValidationDomainError(
      'La fecha seleccionada no corresponde a un día sábado.',
    );
  }
  if (dayType === 'SUNDAY' && utcDay !== 0) {
    throw new ValidationDomainError(
      'La fecha seleccionada no corresponde a un día domingo.',
    );
  }
  if (dayType === 'HOLIDAY' && !isOfficialHoliday) {
    throw new ValidationDomainError(
      'La fecha seleccionada no está registrada en el calendario oficial de feriados.',
    );
  }
}
