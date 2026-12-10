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

export function RuleViolations({ summary }: { summary: DashboardSummary }) {
  const top5 = summary.ruleViolations.top5;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Top 5 de incumplimientos de reglas</CardTitle>
        <CardDescription>
          Departamentos con más registros fuera de las 48 horas y compensatorios vencidos (&gt;5
          días hábiles).
        </CardDescription>
      </CardHeader>
      <CardContent>
        {top5.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No hay incumplimientos registrados en el período.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>#</TableHead>
                <TableHead>Departamento</TableHead>
                <TableHead className="text-right">Fuera de 48h</TableHead>
                <TableHead className="text-right">Vencidos (&gt;5 días)</TableHead>
                <TableHead className="text-right">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {top5.map((d, i) => (
                <TableRow key={d.departmentId}>
                  <TableCell className="text-muted-foreground">{i + 1}</TableCell>
                  <TableCell className="font-medium">{d.departmentName}</TableCell>
                  <TableCell className="text-right">
                    {d.late48hCount > 0 ? (
                      <Badge variant="warning">{d.late48hCount}</Badge>
                    ) : (
                      '0'
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    {d.overdue5dCount > 0 ? (
                      <Badge variant="destructive">{d.overdue5dCount}</Badge>
                    ) : (
                      '0'
                    )}
                  </TableCell>
                  <TableCell className="text-right font-semibold">{d.total}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
