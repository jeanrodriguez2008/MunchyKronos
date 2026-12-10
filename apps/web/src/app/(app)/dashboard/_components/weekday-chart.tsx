import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { DashboardSummary } from '../_schemas/dashboard';

export function WeekdayChart({ summary }: { summary: DashboardSummary }) {
  const items = summary.trendsAndReasons.weekdayIncidence;
  const max = Math.max(...items.map((w) => w.count), 1);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Incidencia por día de la semana</CardTitle>
        <CardDescription>Permisos personales (lun-vie)</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex h-40 items-end gap-2">
          {items.map((w) => (
            <div key={w.weekdayIndex} className="flex flex-1 flex-col items-center gap-2">
              <span className="text-xs font-medium text-muted-foreground">{w.count}</span>
              <div
                className="w-full rounded-t-md bg-primary/80 transition-all"
                style={{ height: `${Math.max((w.count / max) * 100, 4)}%` }}
              />
              <span className="text-xs text-muted-foreground">{w.weekdayLabel}</span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
