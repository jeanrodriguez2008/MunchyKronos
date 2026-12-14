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
import type { WorkRecord } from '../_schemas/compensatory';
import { VoidRecordButton } from './void-record-button';

const DAY_LABELS: Record<string, string> = {
  SATURDAY: 'Sábado',
  SUNDAY: 'Domingo',
  HOLIDAY: 'Feriado',
};

const SHIFT_LABELS: Record<string, string> = {
  FULL_DAY: 'Completa',
  HALF_DAY: 'Media',
};

function fmtDate(iso: string): string {
  return new Date(iso).toLocaleDateString('es-VE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function WorkRecordsTable({
  records,
  canVoid,
}: {
  records: WorkRecord[];
  canVoid: boolean;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Registros de trabajo</CardTitle>
        <CardDescription>Fines de semana y feriados trabajados</CardDescription>
      </CardHeader>
      <CardContent>
        {records.length === 0 ? (
          <p className="text-sm text-muted-foreground">No hay registros en el período.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Trabajador</TableHead>
                <TableHead>Departamento</TableHead>
                <TableHead>Fecha</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Jornada</TableHead>
                <TableHead className="text-right">Generados</TableHead>
                <TableHead className="text-right">Restantes</TableHead>
                <TableHead>Estado</TableHead>
                {canVoid ? <TableHead className="text-right">Acciones</TableHead> : null}
              </TableRow>
            </TableHeader>
            <TableBody>
              {records.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="font-medium">{r.employeeName ?? '—'}</TableCell>
                  <TableCell className="text-muted-foreground">{r.departmentName ?? '—'}</TableCell>
                  <TableCell>{fmtDate(r.workDate)}</TableCell>
                  <TableCell>{DAY_LABELS[r.dayType] ?? r.dayType}</TableCell>
                  <TableCell>{SHIFT_LABELS[r.shiftDuration] ?? r.shiftDuration}</TableCell>
                  <TableCell className="text-right">{r.daysGenerated}</TableCell>
                  <TableCell className="text-right">{r.daysRemaining}</TableCell>
                  <TableCell>
                    {r.status === 'CERTIFIED' ? (
                      <Badge variant="success">Certificado</Badge>
                    ) : (
                      <Badge variant="secondary">Anulado</Badge>
                    )}
                  </TableCell>
                  {canVoid ? (
                    <TableCell className="text-right">
                      {r.status === 'CERTIFIED' ? <VoidRecordButton recordId={r.id} /> : null}
                    </TableCell>
                  ) : null}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
