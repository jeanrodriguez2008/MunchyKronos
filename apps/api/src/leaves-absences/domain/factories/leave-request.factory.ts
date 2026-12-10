import { toUtcMidnight } from '../../../compensatory-days/domain/factories/compensatory-record.factory';
import {
  CompensatoryExpiredError,
  InsufficientBalanceError,
  PolicyViolationError,
  ValidationDomainError,
} from '../../../shared/domain/domain.error';
import { LeaveAbsenceRequestEntity } from '../entities/leave-request.entity';
import {
  calculateLeaveDuration,
  DurationType,
  LeaveClassification,
  LeaveOrigin,
  PersonalReasonCategory,
} from '../value-objects/leave.vo';

export interface CreateLeaveRequestProps {
  employeeId: string;
  departmentId: string;
  dailyScheduledHours: number;
  availableCompensatoryBalance: number;
  enjoyableCompensatoryBalance?: number;
  bypassExpiryOverride?: boolean;
  overrideReason?: string | null;
  classification: LeaveClassification;
  origin: LeaveOrigin;
  startDate: Date;
  endDate: Date;
  durationType: DurationType;
  startTime?: string | null;
  endTime?: string | null;
  reasonCategory: PersonalReasonCategory;
  reasonDetail: string;
  attachmentUrl?: string | null;
  attachmentName?: string | null;
  createdById: string;
  holidayIsoDates: Set<string>;
  blockedDateReason?: string | null;
}

export class LeaveRequestFactory {
  static create(props: CreateLeaveRequestProps): LeaveAbsenceRequestEntity {
    const startDate = toUtcMidnight(props.startDate);
    const endDate = toUtcMidnight(props.endDate);

    if (!props.reasonDetail || props.reasonDetail.trim().length < 5) {
      throw new ValidationDomainError(
        'Debe detallar el motivo de la solicitud o ausencia (mínimo 5 caracteres).',
      );
    }

    const { daysRequested, hoursRequested } = calculateLeaveDuration({
      startDate,
      endDate,
      durationType: props.durationType,
      startTime: props.startTime,
      endTime: props.endTime,
      dailyScheduledHours: props.dailyScheduledHours,
      holidayIsoDates: props.holidayIsoDates,
    });

    if (props.classification === 'COMPENSATORIO_DISFRUTADO') {
      if (props.blockedDateReason) {
        throw new PolicyViolationError(
          `No es posible disfrutar compensatorios en fechas bloqueadas: ${props.blockedDateReason}.`,
        );
      }
      if (props.availableCompensatoryBalance + 1e-9 < daysRequested) {
        throw new InsufficientBalanceError(
          props.availableCompensatoryBalance,
          daysRequested,
        );
      }
      // Regla dura: el disfrute debe ocurrir dentro de los 5 días hábiles posteriores
      // a la generación. Solo un ADMIN puede hacer una excepción con motivo.
      if (
        !props.bypassExpiryOverride &&
        (props.enjoyableCompensatoryBalance ?? 0) + 1e-9 < daysRequested
      ) {
        throw new CompensatoryExpiredError(
          props.enjoyableCompensatoryBalance ?? 0,
          daysRequested,
        );
      }
    }

    const isUnplannedDirect = props.origin === 'MANAGER_UNPLANNED_ABSENCE';
    if (
      isUnplannedDirect &&
      props.classification !== 'AUSENCIA_INJUSTIFICADA' &&
      props.classification !== 'REPOSO_MEDICO'
    ) {
      throw new ValidationDomainError(
        'Las inasistencias no planificadas solo pueden clasificarse como AUSENCIA_INJUSTIFICADA o REPOSO_MEDICO.',
      );
    }

    if (
      !isUnplannedDirect &&
      (props.classification === 'AUSENCIA_INJUSTIFICADA' ||
        props.classification === 'REPOSO_MEDICO')
    ) {
      throw new ValidationDomainError(
        'Las ausencias injustificadas y los reposos médicos solo pueden registrarse como inasistencia no planificada por un responsable de área o administrador.',
      );
    }

    const now = new Date();
    return new LeaveAbsenceRequestEntity(
      null,
      props.employeeId,
      props.departmentId,
      props.classification,
      props.origin,
      isUnplannedDirect ? 'APPROVED' : 'PENDING',
      startDate,
      endDate,
      props.durationType,
      props.startTime ?? null,
      props.endTime ?? null,
      daysRequested,
      hoursRequested,
      props.reasonCategory,
      props.reasonDetail.trim(),
      props.attachmentUrl ?? null,
      props.attachmentName ?? null,
      now,
      props.createdById,
      isUnplannedDirect ? props.createdById : null,
      isUnplannedDirect ? now : null,
      isUnplannedDirect ? 'Registro directo de inasistencia por responsable de área.' : null,
      isUnplannedDirect ? 0 : null,
      null,
      null,
      null,
      props.overrideReason ?? null,
    );
  }
}
