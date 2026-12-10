import {
  CompensatoryExpiredError,
  ForbiddenDomainError,
  InsufficientBalanceError,
  PolicyViolationError,
  ValidationDomainError,
} from '../../../shared/domain/domain.error';
import { LeaveRequestFactory } from './leave-request.factory';

describe('LeaveRequestFactory & LeaveAbsenceRequestEntity', () => {
  const baseProps = {
    employeeId: 'emp-1',
    departmentId: 'dept-1',
    dailyScheduledHours: 8,
    availableCompensatoryBalance: 2.0,
    enjoyableCompensatoryBalance: 2.0,
    classification: 'COMPENSATORIO_DISFRUTADO' as const,
    origin: 'EMPLOYEE_REQUEST' as const,
    startDate: new Date('2026-12-07T00:00:00Z'), // Lunes
    endDate: new Date('2026-12-08T00:00:00Z'), // Martes (2 días hábiles)
    durationType: 'FULL_DAY' as const,
    reasonCategory: 'DISFRUTE_COMPENSATORIO' as const,
    reasonDetail: 'Disfrute de días acumulados de noviembre',
    createdById: 'user-emp-1',
    holidayIsoDates: new Set<string>(),
  };

  it('crea solicitud de disfrute compensatorio validando saldo y días hábiles', () => {
    const req = LeaveRequestFactory.create(baseProps);
    expect(req.status).toBe('PENDING');
    expect(req.daysRequested).toBe(2);
    expect(req.hoursRequested).toBe(16);
  });

  it('lanza InsufficientBalanceError si saldo disponible es menor al solicitado', () => {
    expect(() =>
      LeaveRequestFactory.create({
        ...baseProps,
        availableCompensatoryBalance: 1.5,
      }),
    ).toThrow(InsufficientBalanceError);
  });

  it('lanza CompensatoryExpiredError si el saldo vigente (5 días hábiles) es insuficiente', () => {
    expect(() =>
      LeaveRequestFactory.create({
        ...baseProps,
        enjoyableCompensatoryBalance: 1.0,
      }),
    ).toThrow(CompensatoryExpiredError);
  });

  it('permite el disfrute vencido si se indica excepción con motivo (bypassExpiryOverride)', () => {
    const req = LeaveRequestFactory.create({
      ...baseProps,
      enjoyableCompensatoryBalance: 0,
      bypassExpiryOverride: true,
      overrideReason: 'Excepción aprobada por dirección',
    });
    expect(req.status).toBe('PENDING');
    expect(req.overrideReason).toBe('Excepción aprobada por dirección');
  });

  it('lanza PolicyViolationError si colisiona con una fecha bloqueada del departamento', () => {
    expect(() =>
      LeaveRequestFactory.create({
        ...baseProps,
        blockedDateReason: 'Cierre anual de inventario',
      }),
    ).toThrow(PolicyViolationError);
  });

  it('calcula correctamente permiso personal por horas', () => {
    const req = LeaveRequestFactory.create({
      ...baseProps,
      classification: 'PERMISO_PERSONAL_REMUNERADO',
      endDate: baseProps.startDate,
      durationType: 'HOURLY',
      startTime: '08:00',
      endTime: '12:00',
      reasonCategory: 'DILIGENCIA_BANCARIA',
      reasonDetail: 'Trámite de cuenta bancaria',
    });
    expect(req.hoursRequested).toBe(4);
    expect(req.daysRequested).toBe(0.5);
  });

  it('rechaza que un empleado solicite ausencia injustificada por cuenta propia', () => {
    expect(() =>
      LeaveRequestFactory.create({
        ...baseProps,
        classification: 'AUSENCIA_INJUSTIFICADA',
        reasonCategory: 'INASISTENCIA_SIN_AVISO',
        reasonDetail: 'No asistió a la jornada ordinaria',
      }),
    ).toThrow(ValidationDomainError);
  });

  it('rechaza que un empleado registre reposo médico por cuenta propia', () => {
    expect(() =>
      LeaveRequestFactory.create({
        ...baseProps,
        classification: 'REPOSO_MEDICO',
        reasonCategory: 'REPOSO_MEDICO',
        reasonDetail: 'Reposo indicado por médico tratante',
      }),
    ).toThrow(ValidationDomainError);
  });

  it('permite a un responsable registrar inasistencia no planificada como AUSENCIA_INJUSTIFICADA', () => {
    const req = LeaveRequestFactory.create({
      ...baseProps,
      classification: 'AUSENCIA_INJUSTIFICADA',
      origin: 'MANAGER_UNPLANNED_ABSENCE',
      reasonCategory: 'INASISTENCIA_SIN_AVISO',
      reasonDetail: 'Inasistencia sin aviso previo',
    });
    expect(req.status).toBe('APPROVED');
  });

  it('prohíbe que un usuario apruebe su propia solicitud', () => {
    const req = LeaveRequestFactory.create(baseProps);
    expect(() => req.approve('user-emp-1', 'emp-1', 'Auto-aprobado')).toThrow(
      ForbiddenDomainError,
    );
  });

  it('exige observación obligatoria al rechazar una solicitud', () => {
    const req = LeaveRequestFactory.create(baseProps);
    expect(() => req.reject('user-mgr-1', 'emp-mgr-1', 'No')).toThrow(
      ValidationDomainError,
    );

    req.reject('user-mgr-1', 'emp-mgr-1', 'No hay cobertura operativa en la línea ese día.');
    expect(req.status).toBe('REJECTED');
    expect(req.responseMinutes).toBeGreaterThanOrEqual(0);
  });
});
