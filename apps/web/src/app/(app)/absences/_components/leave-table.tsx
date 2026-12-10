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
import type { Leave } from '../_schemas/absences';
import { CancelButton } from './cancel-button';
import { ReviewActions } from './review-actions';

const CLASS_LABELS: Record<string, string> = {
  COMPENSATORIO_DISFRUTADO: 'Compensatorio disfrutado',
  PERMISO_PERSONAL_REMUNERADO: 'Permiso remunerado',
  PERMISO_PERSONAL_NO_REMUNERADO: 'Permiso no remunerado',
  AUSENCIA_INJUSTIFICADA: 'Ausencia injustificada',
  REPOSO_MEDICO: 'Reposo médico',
};

const STATUS_META: Record<string, { label: string; variant: 'warning' | 'success' | 'destructive' | 'secondary' | 'outline' }> = {
  PENDING: { label: 'Pendiente', variant: 'warning' },
  APPROVED: { label: 'Aprobado', variant: 'success' },
  REJECTED: { label: 'Rechazado', variant: 'destructive' },
  CANCELLED: { label: 'Cancelado', variant: 'secondary' },
  VOIDED: { label: 'Anulado', variant: 'outline' },
};

function fmtDate(iso: string): string {
  return new Date(iso).toLocaleDateString('es-VE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function LeaveTable({
  leaves,
  canReview,
  currentEmployeeId,
}: {
  leaves: Leave[];
  canReview: boolean;
  currentEmployeeId: string | null;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Solicitudes y ausencias</CardTitle>
        <CardDescription>Historial de permisos y ausentismo</CardDescription>
      </CardHeader>
      <CardContent>
        {leaves.length === 0 ? (
          <p className="text-sm text-muted-foreground">No hay solicitudes registradas.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Trabajador</TableHead>
                <TableHead>Clasificación</TableHead>
                <TableHead>Fechas</TableHead>
                <TableHead className="text-right">Días</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {leaves.map((l) => {
                const isOwn = currentEmployeeId != null && l.employeeId === currentEmployeeId;
                const meta = STATUS_META[l.status] ?? { label: l.status, variant: 'outline' as const };
                const sameDay = l.startDate.slice(0, 10) === l.endDate.slice(0, 10);

                return (
                  <TableRow key={l.id}>
                    <TableCell className="font-medium">{l.employeeName ?? '—'}</TableCell>
                    <TableCell>
                      {CLASS_LABELS[l.classification] ?? l.classification}
                      {l.overrideReason ? (
                        <Badge variant="warning" className="ml-2" title={l.overrideReason}>
                          Excepción
                        </Badge>
                      ) : null}
                    </TableCell>
                    <TableCell>
                      {fmtDate(l.startDate)}
                      {!sameDay ? ` — ${fmtDate(l.endDate)}` : ''}
                    </TableCell>
                    <TableCell className="text-right">{l.daysRequested}</TableCell>
                    <TableCell>
                      <Badge variant={meta.variant}>{meta.label}</Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {l.status === 'PENDING' && canReview && !isOwn ? (
                        <ReviewActions leaveId={l.id} />
                      ) : null}
                      {l.status === 'PENDING' && isOwn ? (
                        <CancelButton leaveId={l.id} />
                      ) : null}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
