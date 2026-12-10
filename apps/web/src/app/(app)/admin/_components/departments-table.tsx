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
import type { DepartmentRow } from '../_schemas/admin';

export function DepartmentsTable({ departments }: { departments: DepartmentRow[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Departamentos</CardTitle>
        <CardDescription>Estructura organizativa y umbrales de alerta</CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Código</TableHead>
              <TableHead>Nombre</TableHead>
              <TableHead className="text-right">Horas/día</TableHead>
              <TableHead className="text-right">Umbral alerta</TableHead>
              <TableHead>Responsables</TableHead>
              <TableHead>Estado</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {departments.map((d) => (
              <TableRow key={d.id}>
                <TableCell className="font-medium">{d.code}</TableCell>
                <TableCell>{d.name}</TableCell>
                <TableCell className="text-right">{d.defaultDailyHours}</TableCell>
                <TableCell className="text-right">{d.highBalanceAlertThreshold}</TableCell>
                <TableCell>{d.managers.map((m) => m.email).join(', ') || '—'}</TableCell>
                <TableCell>
                  {d.isActive ? (
                    <Badge variant="success">Activo</Badge>
                  ) : (
                    <Badge variant="secondary">Inactivo</Badge>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
