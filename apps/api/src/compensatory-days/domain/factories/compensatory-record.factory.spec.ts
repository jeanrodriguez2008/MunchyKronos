import {
  PolicyViolationError,
  ValidationDomainError,
} from '../../../shared/domain/domain.error';
import { CompensatoryRecordFactory } from './compensatory-record.factory';

describe('CompensatoryRecordFactory', () => {
  it('crea registro de sábado jornada completa (+1.0 día) con fecha de vencimiento', () => {
    // 2026-12-05 es sábado
    const record = CompensatoryRecordFactory.create({
      employeeId: 'emp-1',
      departmentId: 'dept-1',
      workDate: new Date('2026-12-05T12:00:00Z'),
      dayType: 'SATURDAY',
      shiftDuration: 'FULL_DAY',
      hoursWorked: 8,
      justification: 'Mantenimiento preventivo línea 2',
      certifiedById: 'mgr-1',
      isOfficialHoliday: false,
      policy: { expiryDays: 90, allowHalfDay: true },
    });

    expect(record.daysGenerated).toBe(1.0);
    expect(record.daysRemaining).toBe(1.0);
    expect(record.status).toBe('CERTIFIED');
    expect(record.expiresAt).not.toBeNull();
  });

  it('crea registro de domingo media jornada (+0.5 día)', () => {
    // 2026-12-06 es domingo
    const record = CompensatoryRecordFactory.create({
      employeeId: 'emp-1',
      departmentId: 'dept-1',
      workDate: new Date('2026-12-06T00:00:00Z'),
      dayType: 'SUNDAY',
      shiftDuration: 'HALF_DAY',
      justification: 'Despacho urgente de mercancía',
      certifiedById: 'mgr-1',
      isOfficialHoliday: false,
      policy: { expiryDays: null, allowHalfDay: true },
    });

    expect(record.daysGenerated).toBe(0.5);
    expect(record.expiresAt).toBeNull();
  });

  it('rechaza si el día declarado como SATURDAY no es sábado', () => {
    // 2026-12-07 es lunes
    expect(() =>
      CompensatoryRecordFactory.create({
        employeeId: 'emp-1',
        departmentId: 'dept-1',
        workDate: new Date('2026-12-07T00:00:00Z'),
        dayType: 'SATURDAY',
        shiftDuration: 'FULL_DAY',
        justification: 'Prueba inválida',
        certifiedById: 'mgr-1',
        isOfficialHoliday: false,
        policy: null,
      }),
    ).toThrow(ValidationDomainError);
  });

  it('rechaza día feriado si no está en el calendario oficial de feriados', () => {
    expect(() =>
      CompensatoryRecordFactory.create({
        employeeId: 'emp-1',
        departmentId: 'dept-1',
        workDate: new Date('2026-12-07T00:00:00Z'),
        dayType: 'HOLIDAY',
        shiftDuration: 'FULL_DAY',
        justification: 'Guardia de planta',
        certifiedById: 'mgr-1',
        isOfficialHoliday: false,
        policy: null,
      }),
    ).toThrow(ValidationDomainError);
  });

  it('rechaza media jornada si la política del departamento la prohíbe', () => {
    expect(() =>
      CompensatoryRecordFactory.create({
        employeeId: 'emp-1',
        departmentId: 'dept-1',
        workDate: new Date('2026-12-05T00:00:00Z'),
        dayType: 'SATURDAY',
        shiftDuration: 'HALF_DAY',
        justification: 'Apoyo inventario',
        certifiedById: 'mgr-1',
        isOfficialHoliday: false,
        policy: { expiryDays: 60, allowHalfDay: false },
      }),
    ).toThrow(PolicyViolationError);
  });
});
