import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import type { DepartmentSummary } from '../_schemas/compensatory';

function fmt(n: number): string {
  return n.toLocaleString('es-VE', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}

export function DepartmentSummary({ summary }: { summary: DepartmentSummary }) {
  const topWorkers = summary.workers.filter((w) => w.availableBalance > 0).slice(0, 10);

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total disponible (área)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold">{fmt(summary.totalAvailable)} días</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total generado
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold">{fmt(summary.totalGenerated)} días</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total disfrutado
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold">{fmt(summary.totalUsed)} días</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Personal con días compensatorios pendientes</CardTitle>
          <CardDescription>
            {summary.pendingEnjoymentCount} trabajador(es) aún no han disfrutado su día
            compensatorio.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {topWorkers.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No hay trabajadores con días compensatorios pendientes.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>#</TableHead>
                  <TableHead>Trabajador</TableHead>
                  <TableHead className="text-right">Disponible</TableHead>
                  <TableHead className="text-right">Generado</TableHead>
                  <TableHead className="text-right">Disfrutado</TableHead>
                  <TableHead>Estado</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {topWorkers.map((w, i) => (
                  <TableRow key={w.employeeId}>
                    <TableCell className="text-muted-foreground">{i + 1}</TableCell>
                    <TableCell className="font-medium">
                      {w.fullName}
                      <span className="ml-2 text-xs text-muted-foreground">{w.employeeCode}</span>
                    </TableCell>
                    <TableCell className="text-right font-semibold">
                      {fmt(w.availableBalance)}
                    </TableCell>
                    <TableCell className="text-right">{fmt(w.totalEarned)}</TableCell>
                    <TableCell className="text-right">{fmt(w.totalUsed)}</TableCell>
                    <TableCell>
                      {w.hasOverdue ? (
                        <Badge variant="destructive">Vencido (&gt;5 días)</Badge>
                      ) : (
                        <Badge variant="warning">Pendiente</Badge>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
