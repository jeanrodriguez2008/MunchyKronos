import {
  PolicyViolationError,
  ValidationDomainError,
} from '../../../shared/domain/domain.error';
import {
  CompensatoryPolicyEntity,
  CompensatoryWorkRecordEntity,
} from '../entities/compensatory.entity';
import {
  ShiftDuration,
  shiftDurationToDays,
  validateWeekendOrHolidayDate,
  WeekendDayType,
} from '../value-objects/compensatory.vo';

export interface CreateCompensatoryRecordProps {
  employeeId: string;
  departmentId: string;
  workDate: Date;
  dayType: WeekendDayType;
  shiftDuration: ShiftDuration;
  hoursWorked?: number | null;
  justification: string;
  certifiedById: string;
  isOfficialHoliday: boolean;
  registeredLate?: boolean;
  policy: Pick<CompensatoryPolicyEntity, 'expiryDays' | 'allowHalfDay'> | null;
}

export class CompensatoryRecordFactory {
  static create(props: CreateCompensatoryRecordProps): CompensatoryWorkRecordEntity {
    const normalizedDate = toUtcMidnight(props.workDate);

    if (normalizedDate.getTime() > toUtcMidnight(new Date()).getTime()) {
      throw new ValidationDomainError(
        'No se puede certificar trabajo compensatorio en una fecha futura.',
      );
    }

    validateWeekendOrHolidayDate(
      normalizedDate,
      props.dayType,
      props.isOfficialHoliday,
    );

    if (props.shiftDuration === 'HALF_DAY' && props.policy && !props.policy.allowHalfDay) {
      throw new PolicyViolationError(
        'La política del departamento no permite certificar medias jornadas compensatorias.',
      );
    }

    if (!props.justification || props.justification.trim().length < 5) {
      throw new ValidationDomainError(
        'La justificación de la labor en fin de semana/feriado es obligatoria.',
      );
    }

    const daysGenerated = shiftDurationToDays(props.shiftDuration);

    let expiresAt: Date | null = null;
    if (props.policy?.expiryDays && props.policy.expiryDays > 0) {
      expiresAt = new Date(normalizedDate);
      expiresAt.setUTCDate(expiresAt.getUTCDate() + props.policy.expiryDays);
    }

    return new CompensatoryWorkRecordEntity(
      null,
      props.employeeId,
      props.departmentId,
      normalizedDate,
      props.dayType,
      props.shiftDuration,
      daysGenerated,
      daysGenerated,
      props.hoursWorked ?? null,
      props.justification.trim(),
      'CERTIFIED',
      props.registeredLate ?? false,
      expiresAt,
      props.certifiedById,
      new Date(),
    );
  }
}

export function toUtcMidnight(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}
