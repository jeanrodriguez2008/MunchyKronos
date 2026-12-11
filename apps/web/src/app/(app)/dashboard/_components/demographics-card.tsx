import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { DashboardSummary } from '../_schemas/dashboard';

export function DemographicsCard({ summary }: { summary: DashboardSummary }) {
  const d = summary.demographics;
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm">Diversidad por sexo</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="rounded-lg bg-muted/50 p-3">
            <div className="text-2xl font-semibold">{d.total}</div>
            <div className="text-xs text-muted-foreground">Total</div>
          </div>
          <div className="rounded-lg bg-muted/50 p-3">
            <div className="text-2xl font-semibold">{d.male}</div>
            <div className="text-xs text-muted-foreground">Hombres</div>
          </div>
          <div className="rounded-lg bg-muted/50 p-3">
            <div className="text-2xl font-semibold">{d.female}</div>
            <div className="text-xs text-muted-foreground">Mujeres</div>
          </div>
        </div>
        <div className="mt-3">
          <div className="mb-1 flex justify-between text-xs text-muted-foreground">
            <span>Mujeres</span>
            <span>{d.femalePct.toFixed(1)}%</span>
          </div>
          <div className="h-2 w-full rounded-full bg-muted">
            <div
              className="h-2 rounded-full bg-primary"
              style={{ width: `${Math.min(d.femalePct, 100)}%` }}
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
