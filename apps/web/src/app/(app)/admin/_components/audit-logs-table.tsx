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
import type { AuditLogRow } from '../_schemas/admin';

function fmtDate(iso: string): string {
  return new Date(iso).toLocaleString('es-VE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function AuditLogsTable({ logs }: { logs: AuditLogRow[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Bitácora de auditoría</CardTitle>
        <CardDescription>Últimas acciones registradas en el sistema</CardDescription>
      </CardHeader>
      <CardContent>
        {logs.length === 0 ? (
          <p className="text-sm text-muted-foreground">No hay eventos registrados.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Fecha</TableHead>
                <TableHead>Actor</TableHead>
                <TableHead>Acción</TableHead>
                <TableHead>Entidad</TableHead>
                <TableHead>Motivo</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {logs.map((l) => (
                <TableRow key={l.id}>
                  <TableCell>{fmtDate(l.createdAt)}</TableCell>
                  <TableCell className="font-medium">{l.actorEmail}</TableCell>
                  <TableCell>{l.action}</TableCell>
                  <TableCell>{l.entityType}</TableCell>
                  <TableCell className="max-w-[240px] truncate">{l.reason ?? '—'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
