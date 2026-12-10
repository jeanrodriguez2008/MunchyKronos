import { CalendarDays, Clock3, TrendingDown, TriangleAlert } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { DashboardSummary } from '../_schemas/dashboard';
import { formatDays, formatHours, formatPct } from './format';

interface StatCardProps {
  title: string;
  value: string;
  hint: string;
  icon: React.ReactNode;
}

function StatCard({ title, value, hint, icon }: StatCardProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        <span className="text-muted-foreground">{icon}</span>
      </CardHeader>
      <CardContent>
        <div className="text-3xl font-semibold tracking-tight">{value}</div>
        <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
      </CardContent>
    </Card>
  );
}

export function KpiCards({ summary }: { summary: DashboardSummary }) {
  const { absenteeism, compensatoryLiability, approvalSla } = summary;

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard
        title="Tasa de ausentismo"
        value={formatPct(absenteeism.globalRatePct)}
        hint={`${formatDays(absenteeism.totalAbsenceDays)} días de ${formatDays(absenteeism.totalScheduledDays)} programados`}
        icon={<TrendingDown className="size-4" />}
      />
      <StatCard
        title="Saldo pendiente compensatorios"
        value={`${formatDays(compensatoryLiability.totalPendingBalanceDays)} días`}
        hint={`${formatDays(compensatoryLiability.totalGeneratedDays)} generados · ${formatDays(compensatoryLiability.totalEnjoyedDays)} disfrutados`}
        icon={<CalendarDays className="size-4" />}
      />
      <StatCard
        title="Solicitudes pendientes"
        value={String(approvalSla.totalPendingRequests)}
        hint="Permisos por aprobar en el período"
        icon={<TriangleAlert className="size-4" />}
      />
      <StatCard
        title="Tiempo promedio de respuesta"
        value={formatHours(approvalSla.globalAvgHours)}
        hint={`${approvalSla.globalAvgMinutes} min promedio de aprobación`}
        icon={<Clock3 className="size-4" />}
      />
    </div>
  );
}
