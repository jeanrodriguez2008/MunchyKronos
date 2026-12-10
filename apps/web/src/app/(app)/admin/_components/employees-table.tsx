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
import type { AdminEmployeeRow } from '../_schemas/admin';

function fmt(n: number): string {
  return n.toLocaleString('es-VE', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}

export function EmployeesTable({ employees }: { employees: AdminEmployeeRow[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Trabajadores</CardTitle>
        <CardDescription>Fichas de nómina y saldos compensatorios</CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Ficha</TableHead>
              <TableHead>Nombre</TableHead>
              <TableHead>Cédula</TableHead>
              <TableHead>Departamento</TableHead>
              <TableHead>Cargo</TableHead>
              <TableHead className="text-right">Saldo comp.</TableHead>
              <TableHead>Estado</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {employees.map((e) => (
              <TableRow key={e.id}>
                <TableCell className="font-medium">{e.employeeCode}</TableCell>
                <TableCell>
                  {e.firstName} {e.lastName}
                </TableCell>
                <TableCell>{e.nationalId}</TableCell>
                <TableCell>{e.departmentName}</TableCell>
                <TableCell>{e.positionName}</TableCell>
                <TableCell className="text-right">
                  {fmt(e.availableCompensatoryBalance)}
                </TableCell>
                <TableCell>
                  {e.isActive ? (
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
