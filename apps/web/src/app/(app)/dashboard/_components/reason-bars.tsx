import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { DashboardSummary } from '../_schemas/dashboard';
import { formatDays } from './format';

const REASON_LABELS: Record<string, string> = {
  DISFRUTE_COMPENSATORIO: 'Disfrute compensatorio',
  DILIGENCIA_BANCARIA: 'Diligencia bancaria',
  TRAMITE_LEGAL: 'Trámite legal',
  CITA_MEDICA: 'Cita médica',
  ASUNTO_FAMILIAR: 'Asunto familiar',
  ESTUDIOS: 'Estudios',
  INASISTENCIA_SIN_AVISO: 'Inasistencia sin aviso',
  REPOSO_MEDICO: 'Reposo médico',
  OTRO: 'Otro',
};

export function ReasonBars({ summary }: { summary: DashboardSummary }) {
  const topReasons = summary.trendsAndReasons.topReasons;
  const max = Math.max(...topReasons.map((r) => r.totalDays), 1);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Top motivos de permiso</CardTitle>
        <CardDescription>Días acumulados por motivo</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {topReasons.length === 0 ? (
          <p className="text-sm text-muted-foreground">Sin datos en el período.</p>
        ) : (
          topReasons.slice(0, 6).map((r) => (
            <div key={r.reasonCategory}>
              <div className="mb-1 flex items-center justify-between text-sm">
                <span className="font-medium">{REASON_LABELS[r.reasonCategory] ?? r.reasonCategory}</span>
                <span className="text-muted-foreground">
                  {formatDays(r.totalDays)} d · {r.count} casos
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary"
                  style={{ width: `${(r.totalDays / max) * 100}%` }}
                />
              </div>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
