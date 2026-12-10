'use client';

import { useActionState, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import {
  deleteUserAction,
  resetUserPasswordAction,
  updateUserRoleAction,
  updateUserStatusAction,
  type ManageState,
} from '../_actions/manage-users';
import type { UserRow } from '../_schemas/admin';

const STATUS_META: Record<
  UserRow['status'],
  { label: string; variant: 'warning' | 'success' | 'destructive' }
> = {
  PENDING: { label: 'Pendiente', variant: 'warning' },
  ACTIVE: { label: 'Activo', variant: 'success' },
  BLOCKED: { label: 'Bloqueado', variant: 'destructive' },
};

export function UserRowActions({ user, isSelf }: { user: UserRow; isSelf: boolean }) {
  const [mode, setMode] = useState<'idle' | 'reset' | 'delete'>('idle');
  const [, statusAction, statusPending] = useActionState(updateUserStatusAction, {} as ManageState);
  const [, roleAction] = useActionState(updateUserRoleAction, {} as ManageState);
  const [resetState, resetAction, resetPending] = useActionState(
    resetUserPasswordAction,
    {} as ManageState,
  );
  const [deleteState, deleteAction, deletePending] = useActionState(
    deleteUserAction,
    {} as ManageState,
  );

  const meta = STATUS_META[user.status];

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <Badge variant={meta.variant}>{meta.label}</Badge>

      <form action={roleAction} className="flex items-center">
        <input type="hidden" name="userId" value={user.id} />
        <Select
          name="role"
          defaultValue={user.role}
          disabled={isSelf}
          className="h-8 w-auto text-xs"
          onChange={(e) => e.currentTarget.form?.requestSubmit()}
        >
          <option value="ADMIN">Administrador</option>
          <option value="AREA_MANAGER">Responsable de área</option>
          <option value="EMPLOYEE">Trabajador</option>
        </Select>
      </form>

      {user.status === 'PENDING' ? (
        <form action={statusAction}>
          <input type="hidden" name="userId" value={user.id} />
          <input type="hidden" name="status" value="ACTIVE" />
          <Button type="submit" size="sm" disabled={statusPending}>
            Aprobar
          </Button>
        </form>
      ) : null}

      {user.status === 'ACTIVE' && !isSelf ? (
        <form action={statusAction}>
          <input type="hidden" name="userId" value={user.id} />
          <input type="hidden" name="status" value="BLOCKED" />
          <Button type="submit" size="sm" variant="outline" disabled={statusPending}>
            Bloquear
          </Button>
        </form>
      ) : null}

      {user.status === 'BLOCKED' ? (
        <form action={statusAction}>
          <input type="hidden" name="userId" value={user.id} />
          <input type="hidden" name="status" value="ACTIVE" />
          <Button type="submit" size="sm" variant="outline" disabled={statusPending}>
            Desbloquear
          </Button>
        </form>
      ) : null}

      {mode === 'reset' ? (
        <form action={resetAction} className="flex items-center gap-1">
          <input type="hidden" name="userId" value={user.id} />
          <Input
            name="newPassword"
            type="text"
            placeholder="Nueva clave"
            className="h-8 w-28 text-xs"
            autoComplete="off"
          />
          <Button type="submit" size="sm" variant="secondary" disabled={resetPending}>
            OK
          </Button>
          <Button type="button" size="sm" variant="ghost" onClick={() => setMode('idle')}>
            ✕
          </Button>
          {resetState.error ? (
            <span className="text-xs text-destructive">{resetState.error}</span>
          ) : null}
        </form>
      ) : (
        <Button size="sm" variant="ghost" onClick={() => setMode('reset')}>
          Resetear clave
        </Button>
      )}

      {!isSelf ? (
        mode === 'delete' ? (
          <form action={deleteAction} className="flex items-center gap-1">
            <input type="hidden" name="userId" value={user.id} />
            <Button type="submit" size="sm" variant="destructive" disabled={deletePending}>
              Confirmar
            </Button>
            <Button type="button" size="sm" variant="ghost" onClick={() => setMode('idle')}>
              Cancelar
            </Button>
            {deleteState.error ? (
              <span className="text-xs text-destructive">{deleteState.error}</span>
            ) : null}
          </form>
        ) : (
          <Button
            size="sm"
            variant="ghost"
            className="text-destructive"
            onClick={() => setMode('delete')}
          >
            Eliminar
          </Button>
        )
      ) : null}
    </div>
  );
}
