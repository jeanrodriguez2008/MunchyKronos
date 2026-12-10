import { getSession } from '@/lib/auth';
import {
  getBalance,
  getDepartmentSummary,
  listEmployees,
  listWorkRecords,
} from './_services/compensatory';
import { BalanceCards } from './_components/balance-cards';
import { CertifyForm } from './_components/certify-form';
import { DepartmentSummary } from './_components/department-summary';
import { WorkRecordsTable } from './_components/work-records-table';

export default async function CompensatoryPage() {
  const session = await getSession();
  if (!session) return null;

  const isEmployee = session.role === 'EMPLOYEE';
  const canCertify = session.role === 'ADMIN' || session.role === 'AREA_MANAGER';
  const canVoid = session.role === 'ADMIN';

  if (isEmployee) {
    if (!session.employee) {
      return (
        <div className="space-y-6">
          <header>
            <h1 className="text-2xl font-semibold tracking-tight">Mis días compensatorios</h1>
          </header>
          <p className="text-sm text-muted-foreground">
            Tu usuario no tiene una ficha de trabajador asociada. Contacta al departamento de
            Nómina.
          </p>
        </div>
      );
    }

    const [balance, records] = await Promise.all([
      getBalance(session.employee.id).catch(() => null),
      listWorkRecords({ employeeId: session.employee.id }),
    ]);

    return (
      <div className="space-y-6">
        <header>
          <h1 className="text-2xl font-semibold tracking-tight">Mis días compensatorios</h1>
          <p className="text-sm text-muted-foreground">
            Tu saldo e historial de fines de semana y feriados trabajados.
          </p>
        </header>

        {balance ? <BalanceCards balance={balance} /> : null}
        <WorkRecordsTable records={records} canVoid={false} />
      </div>
    );
  }

  const [records, employees, summary] = await Promise.all([
    listWorkRecords(),
    listEmployees().catch(() => []),
    getDepartmentSummary().catch(() => null),
  ]);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Días compensatorios</h1>
        <p className="text-sm text-muted-foreground">
          Certificación de trabajo en fines de semana y feriados.
        </p>
      </header>

      {summary ? <DepartmentSummary summary={summary} /> : null}
      {canCertify ? <CertifyForm employees={employees} /> : null}
      <WorkRecordsTable records={records} canVoid={canVoid} />
    </div>
  );
}
