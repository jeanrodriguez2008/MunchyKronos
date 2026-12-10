import { ForbiddenDomainError } from '../../../shared/domain/domain.error';
import { AuthenticatedUser } from '../../../shared/security/authenticated-user.interface';
import { KpiQueryPort } from '../ports/kpi-query.port';
import { DashboardKpisService } from './dashboard-kpis.service';

describe('DashboardKpisService', () => {
  const managerActor: AuthenticatedUser = {
    userId: 'u-mgr',
    email: 'mgr@munchy.com.ve',
    role: 'AREA_MANAGER',
    effectivePermissions: [],
    employeeId: 'e-mgr',
    departmentId: 'dept-prod',
    managedDepartmentIds: ['dept-prod'],
  };

  const adminActor: AuthenticatedUser = {
    ...managerActor,
    userId: 'u-adm',
    role: 'ADMIN',
  };

  const makeService = () => {
    const kpiQuery: KpiQueryPort = {
      getDashboardSummary: jest.fn().mockResolvedValue({ range: { from: '2026-12-01', to: '2026-12-10' } }),
      getPayrollExportRows: jest.fn().mockResolvedValue([
        {
          employeeCode: 'MK-001',
          nationalId: 'V-12345678',
          fullName: 'Juan Pérez',
          departmentName: 'Producción',
          positionName: 'Operador',
          compensatoryAvailableBalance: 1.5,
          compensatoryEarnedInPeriod: 2.0,
          compensatoryEnjoyedDays: 0.5,
          personalPaidDays: 1.0,
          personalUnpaidDays: 0,
          unjustifiedAbsenceDays: 0,
          medicalLeaveDays: 0,
          totalAbsenceDays: 1.0,
        },
      ]),
    };

    return { service: new DashboardKpisService(kpiQuery), kpiQuery };
  };

  it('filtra automáticamente al departamento del AREA_MANAGER', async () => {
    const { service, kpiQuery } = makeService();
    await service.getSummary(managerActor, {});
    expect(kpiQuery.getDashboardSummary).toHaveBeenCalledWith(
      expect.objectContaining({ departmentIds: ['dept-prod'] }),
    );
  });

  it('impide que un AREA_MANAGER consulte KPIs de un departamento ajeno', async () => {
    const { service } = makeService();
    await expect(
      service.getSummary(managerActor, { departmentId: 'dept-log' }),
    ).rejects.toThrow(ForbiddenDomainError);
  });

  it('exporta archivo CSV con BOM UTF-8 para cierre de nómina', async () => {
    const { service } = makeService();
    const file = await service.exportPayrollReport(adminActor, { format: 'csv' });

    expect(file.filename).toMatch(/\.csv$/);
    const content = file.buffer.toString('utf8');
    expect(content).toContain('MK-001');
    expect(content).toContain('Juan Pérez');
  });
});
