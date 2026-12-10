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
      classification?: KpiFilter['classification'];
    },
  ) {
    const filter = this.buildScopedFilter(actor, input);
    return this.kpiQuery.getDashboardSummary(filter);
  }

  async exportPayrollReport(
    actor: AuthenticatedUser,
    input: {
      from?: Date;
      to?: Date;
      departmentId?: string;
      format: 'csv' | 'xlsx';
    },
  ): Promise<{ filename: string; contentType: string; buffer: Buffer }> {
    const filter = this.buildScopedFilter(actor, input);
    const rows = await this.kpiQuery.getPayrollExportRows(filter);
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
        classification: input.classification,
      };
    }

    return {
      from,
      to,
      departmentId: input.departmentId,
      classification: input.classification,
    };
  }

  private toCsvBuffer(rows: PayrollExportRow[]): Buffer {
    const headers = [
      'Ficha',
      'Cedula',
      'Trabajador',
      'Departamento',
      'Cargo',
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
          r.departmentName,
          r.positionName,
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
      'Departamento',
      'Cargo',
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
          <Cell><Data ss:Type="String">${escXml(r.departmentName)}</Data></Cell>
          <Cell><Data ss:Type="String">${escXml(r.positionName)}</Data></Cell>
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
