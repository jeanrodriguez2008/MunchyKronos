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
import type { UserRow } from '../_schemas/admin';
import { UserRowActions } from './user-row-actions';

export function UsersTable({
  users,
  currentUserId,
}: {
  users: UserRow[];
  currentUserId: string;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Gestión de usuarios</CardTitle>
        <CardDescription>
          Aprobar, asignar roles, bloquear, resetear claves y eliminar cuentas.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {users.length === 0 ? (
          <p className="text-sm text-muted-foreground">No hay usuarios registrados.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Correo</TableHead>
                <TableHead>Ficha vinculada</TableHead>
                <TableHead>Estado · Rol · Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((u) => (
                <TableRow key={u.id}>
                  <TableCell className="font-medium">
                    {u.email}
                    {u.id === currentUserId ? (
                      <span className="ml-2 text-xs text-muted-foreground">(tú)</span>
                    ) : null}
                  </TableCell>
                  <TableCell>{u.employeeId ? 'Sí' : '—'}</TableCell>
                  <TableCell>
                    <UserRowActions user={u} isSelf={u.id === currentUserId} />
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
