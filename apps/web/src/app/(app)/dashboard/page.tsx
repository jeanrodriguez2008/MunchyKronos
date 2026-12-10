import { getSession } from '@/lib/auth';
import { getDashboardSummary } from './_services/dashboard';
import { AlertsTable } from './_components/alerts-table';
import { DepartmentTable } from './_components/department-table';
import { EmployeeDashboard } from './_components/employee-dashboard';
import { formatRange } from './_components/format';
import { KpiCards } from './_components/kpi-cards';
import { ReasonBars } from './_components/reason-bars';
import { RuleViolations } from './_components/rule-violations';
import { WeekdayChart } from './_components/weekday-chart';

export default async function DashboardPage() {
  const session = await getSession();

  if (session?.role === 'EMPLOYEE') {
    return <EmployeeDashboard session={session} />;
  }

  const summary = await getDashboardSummary();

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard de nómina</h1>
        <p className="text-sm text-muted-foreground">
          Período: {formatRange(summary.range.from, summary.range.to)}
        </p>
      </header>

      <KpiCards summary={summary} />
      <DepartmentTable summary={summary} />

      <RuleViolations summary={summary} />

      <div className="grid gap-6 lg:grid-cols-2">
        <ReasonBars summary={summary} />
        <WeekdayChart summary={summary} />
      </div>

      <AlertsTable summary={summary} />
    </div>
  );
}
