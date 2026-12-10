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
import { formatDays } from './format';

export function AlertsTable({ summary }: { summary: DashboardSummary }) {
  const alerts = summary.payrollAlerts;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Alertas de nómina</CardTitle>
        <CardDescription>Reincidencia en permisos y saldos altos de compensatorios</CardDescription>
      </CardHeader>
      <CardContent>
        {alerts.length === 0 ? (
          <p className="text-sm text-muted-foreground">Sin alertas en el período.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Trabajador</TableHead>
                <TableHead>Departamento</TableHead>
                <TableHead className="text-right">Saldo comp.</TableHead>
                <TableHead>Motivo</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {alerts.map((a) => (
                <TableRow key={a.employeeId}>
                  <TableCell className="font-medium">
                    {a.fullName}
                    <span className="ml-2 text-xs text-muted-foreground">{a.employeeCode}</span>
                  </TableCell>
                  <TableCell>{a.departmentName}</TableCell>
                  <TableCell className="text-right">
                    {formatDays(a.availableCompensatoryBalance)} d
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {a.alertReasons.map((reason) => (
                        <Badge key={reason} variant="warning">
                          {reason}
                        </Badge>
                      ))}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
