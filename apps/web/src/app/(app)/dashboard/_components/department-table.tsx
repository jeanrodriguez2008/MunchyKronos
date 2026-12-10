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
import type { DashboardSummary } from '../_schemas/dashboard';
import { formatDays, formatPct } from './format';

export function DepartmentTable({ summary }: { summary: DashboardSummary }) {
  const absenteeism = summary.absenteeism.byDepartment;
  const compMap = new Map(
    summary.compensatoryLiability.byDepartment.map((c) => [c.departmentId, c]),
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>Resumen por departamento</CardTitle>
        <CardDescription>Ausentismo y pasivo laboral de compensatorios</CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Departamento</TableHead>
              <TableHead className="text-right">Empleados</TableHead>
              <TableHead className="text-right">Ausentismo</TableHead>
              <TableHead className="text-right">Permisos (días)</TableHead>
              <TableHead className="text-right">Comp. generados</TableHead>
              <TableHead className="text-right">Comp. pendientes</TableHead>
              <TableHead className="text-right">Alerta</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {absenteeism.map((d) => {
              const c = compMap.get(d.departmentId);
              return (
                <TableRow key={d.departmentId}>
                  <TableCell className="font-medium">{d.departmentName}</TableCell>
                  <TableCell className="text-right">{d.activeEmployees}</TableCell>
                  <TableCell className="text-right">{formatPct(d.absenteeismRatePct)}</TableCell>
                  <TableCell className="text-right">{formatDays(d.personalLeaveDays)}</TableCell>
                  <TableCell className="text-right">{formatDays(c?.generatedDays ?? 0)}</TableCell>
                  <TableCell className="text-right">
                    {formatDays(c?.pendingBalanceDays ?? 0)}
                  </TableCell>
                  <TableCell className="text-right">
                    {c?.isHighAccumulationAlert ? (
                      <Badge variant="warning">Alta acumulación</Badge>
                    ) : (
                      <Badge variant="outline">OK</Badge>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
