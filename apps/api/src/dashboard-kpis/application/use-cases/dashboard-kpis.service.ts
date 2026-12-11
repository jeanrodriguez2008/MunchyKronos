import { Inject, Injectable } from '@nestjs/common';
import { ForbiddenDomainError, ValidationDomainError } from '../../../shared/domain/domain.error';
import { AuthenticatedUser } from '../../../shared/security/authenticated-user.interface';
import {
  KPI_QUERY_PORT,
  KpiFilter,
  KpiQueryPort,
  PayrollExportRow,
} from '../ports/kpi-query.port';

@Injectable()
export class DashboardKpisService {
  /**
   * Caché corta (20 s) del resumen KPI. Es una agregación costosa y su
   * contenido cambia poco entre navegaciones; la clave incluye el alcance
   * del usuario para no mezclar datos entre roles/sedes.
   */
  private readonly summaryCache = new Map<
    string,
    { value: Awaited<ReturnType<KpiQueryPort['getDashboardSummary']>>; expires: number }
  >();
  private static readonly SUMMARY_TTL_MS = 20_000;

  constructor(
    @Inject(KPI_QUERY_PORT)
    private readonly kpiQuery: KpiQueryPort,
  ) {}

  async getSummary(
    actor: AuthenticatedUser,
    input: {
      from?: Date;
      to?: Date;
      departmentId?: string;
      locationId?: string;
      classification?: KpiFilter['classification'];
    },
  ) {
    const filter = this.buildScopedFilter(actor, input);
    const scope =
      actor.role === 'AREA_MANAGER'
        ? [...actor.managedDepartmentIds].sort().join(',')
        : (filter.departmentId ?? '*');
    const key = [
      actor.role,
      scope,
      filter.from.toISOString().slice(0, 10),
      filter.to.toISOString().slice(0, 10),
      filter.locationId ?? '',
      filter.classification ?? '',
    ].join('|');

    const now = Date.now();
    const hit = this.summaryCache.get(key);
    if (hit && hit.expires > now) return hit.value;

    const value = await this.kpiQuery.getDashboardSummary(filter);
    if (this.summaryCache.size > 50) this.summaryCache.clear();
    this.summaryCache.set(key, { value, expires: now + DashboardKpisService.SUMMARY_TTL_MS });
    return value;
  }

  async exportPayrollReport(
    actor: AuthenticatedUser,
    input: {
      from?: Date;
      to?: Date;
      departmentId?: string;
      locationId?: string;
      format: 'csv' | 'xlsx';
    },
  ): Promise<{ filename: string; contentType: string; buffer: Buffer }> {
    const filter = this.buildScopedFilter(actor, input);
    const rows = sortPayrollRows(await this.kpiQuery.getPayrollExportRows(filter));
    const dateTag = `${filter.from.toISOString().slice(0, 10)}_${filter.to.toISOString().slice(0, 10)}`;

    if (input.format === 'csv') {
      const csv = this.toCsvBuffer(rows);
      return {
        filename: `munchykronos-nomina-${dateTag}.csv`,
        contentType: 'text/csv; charset=utf-8',
        buffer: csv,
      };
    }

    const spreadsheet = this.toExcelSpreadsheetMlBuffer(rows, dateTag);
    return {
      filename: `munchykronos-nomina-${dateTag}.xls`,
      contentType: 'application/vnd.ms-excel; charset=utf-8',
      buffer: spreadsheet,
    };
  }

  private buildScopedFilter(
    actor: AuthenticatedUser,
    input: {
      from?: Date;
      to?: Date;
      departmentId?: string;
      locationId?: string;
      classification?: KpiFilter['classification'];
    },
  ): KpiFilter {
    const now = new Date();
    const defaultFrom = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    const defaultTo = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));

    const from = input.from ? toUtcDate(input.from) : defaultFrom;
    const to = input.to ? toUtcDate(input.to) : defaultTo;

    if (to.getTime() < from.getTime()) {
      throw new ValidationDomainError('La fecha fin no puede ser anterior a la fecha inicio.');
    }

    if (actor.role === 'AREA_MANAGER') {
      if (input.departmentId && !actor.managedDepartmentIds.includes(input.departmentId)) {
        throw new ForbiddenDomainError('Departamento fuera de su alcance.');
      }
      return {
        from,
        to,
        departmentIds: input.departmentId
          ? [input.departmentId]
          : actor.managedDepartmentIds,
        locationId: input.locationId,
        classification: input.classification,
      };
    }

    return {
      from,
      to,
      departmentId: input.departmentId,
      locationId: input.locationId,
      classification: input.classification,
    };
  }

  private toCsvBuffer(rows: PayrollExportRow[]): Buffer {
    const headers = [
      'Ficha',
      'Cedula',
      'Trabajador',
      'Sede',
      'Departamento',
      'Cargo',
      'Sexo',
      'Tipo de Nomina',
      'Antiguedad (anios)',
      'Saldo Compensatorio Disponible',
      'Compensatorios Generados (Periodo)',
      'Compensatorio Disfrutado (Dias)',
      'Permiso Personal Remunerado (Dias)',
      'Permiso Personal No Remunerado (Dias)',
      'Ausencia Injustificada (Dias)',
      'Reposo Medico (Dias)',
      'Total Ausencias sin Compensatorio (Dias)',
    ];

    const escapeCsv = (val: string | number) => {
      const str = String(val ?? '');
      return `"${str.replace(/"/g, '""')}"`;
    };

    const lines = [
      headers.map(escapeCsv).join(','),
      ...rows.map((r) =>
        [
          r.employeeCode,
          r.nationalId,
          r.fullName,
          r.locationName,
          r.departmentName,
          r.positionName,
          genderLabel(r.gender),
          payrollLabel(r.payrollType),
          r.yearsOfService,
          r.compensatoryAvailableBalance.toFixed(2),
          r.compensatoryEarnedInPeriod.toFixed(2),
          r.compensatoryEnjoyedDays.toFixed(2),
          r.personalPaidDays.toFixed(2),
          r.personalUnpaidDays.toFixed(2),
          r.unjustifiedAbsenceDays.toFixed(2),
          r.medicalLeaveDays.toFixed(2),
          r.totalAbsenceDays.toFixed(2),
        ]
          .map(escapeCsv)
          .join(','),
      ),
    ];

    // BOM UTF-8 para compatibilidad inmediata con Microsoft Excel en español
    return Buffer.from('\uFEFF' + lines.join('\r\n'), 'utf8');
  }

  private toExcelSpreadsheetMlBuffer(rows: PayrollExportRow[], dateTag: string): Buffer {
    const escXml = (v: string | number) =>
      String(v ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');

    const headerCells = [
      'Ficha',
      'Cédula',
      'Trabajador',
      'Sede',
      'Departamento',
      'Cargo',
      'Sexo',
      'Tipo de Nómina',
      'Antigüedad (años)',
      'Saldo Comp. Disponible',
      'Comp. Generados',
      'Comp. Disfrutados',
      'Permiso Remunerado',
      'Permiso No Remunerado',
      'Ausencia Injustificada',
      'Reposo Médico',
      'Total Ausencias (Días)',
    ]
      .map((h) => `<Cell><Data ss:Type="String">${escXml(h)}</Data></Cell>`)
      .join('');

    const dataRows = rows
      .map(
        (r) => `<Row>
          <Cell><Data ss:Type="String">${escXml(r.employeeCode)}</Data></Cell>
          <Cell><Data ss:Type="String">${escXml(r.nationalId)}</Data></Cell>
          <Cell><Data ss:Type="String">${escXml(r.fullName)}</Data></Cell>
          <Cell><Data ss:Type="String">${escXml(r.locationName)}</Data></Cell>
          <Cell><Data ss:Type="String">${escXml(r.departmentName)}</Data></Cell>
          <Cell><Data ss:Type="String">${escXml(r.positionName)}</Data></Cell>
          <Cell><Data ss:Type="String">${escXml(genderLabel(r.gender))}</Data></Cell>
          <Cell><Data ss:Type="String">${escXml(payrollLabel(r.payrollType))}</Data></Cell>
          <Cell><Data ss:Type="Number">${r.yearsOfService}</Data></Cell>
          <Cell><Data ss:Type="Number">${r.compensatoryAvailableBalance.toFixed(2)}</Data></Cell>
          <Cell><Data ss:Type="Number">${r.compensatoryEarnedInPeriod.toFixed(2)}</Data></Cell>
          <Cell><Data ss:Type="Number">${r.compensatoryEnjoyedDays.toFixed(2)}</Data></Cell>
          <Cell><Data ss:Type="Number">${r.personalPaidDays.toFixed(2)}</Data></Cell>
          <Cell><Data ss:Type="Number">${r.personalUnpaidDays.toFixed(2)}</Data></Cell>
          <Cell><Data ss:Type="Number">${r.unjustifiedAbsenceDays.toFixed(2)}</Data></Cell>
          <Cell><Data ss:Type="Number">${r.medicalLeaveDays.toFixed(2)}</Data></Cell>
          <Cell><Data ss:Type="Number">${r.totalAbsenceDays.toFixed(2)}</Data></Cell>
        </Row>`,
      )
      .join('\n');

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
 <Worksheet ss:Name="Cierre_${escXml(dateTag)}">
  <Table>
   <Row>${headerCells}</Row>
   ${dataRows}
  </Table>
 </Worksheet>
</Workbook>`;

    return Buffer.from(xml, 'utf8');
  }
}

function toUtcDate(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

const PAYROLL_SORT_ORDER: Record<string, number> = {
  CONFIDENCIAL: 0,
  MENSUAL: 1,
  SEMANAL: 2,
};

function sortPayrollRows(rows: PayrollExportRow[]): PayrollExportRow[] {
  return [...rows].sort(
    (a, b) =>
      (PAYROLL_SORT_ORDER[a.payrollType ?? ''] ?? 3) -
        (PAYROLL_SORT_ORDER[b.payrollType ?? ''] ?? 3) ||
      a.departmentName.localeCompare(b.departmentName) ||
      a.fullName.localeCompare(b.fullName),
  );
}

function payrollLabel(value: string | null): string {
  if (!value) return '';
  return value.charAt(0) + value.slice(1).toLowerCase();
}

function genderLabel(value: string | null): string {
  if (value === 'M') return 'Masculino';
  if (value === 'F') return 'Femenino';
  return value ?? '';
}
