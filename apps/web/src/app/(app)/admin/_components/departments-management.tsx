'use client';

import { useActionState, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import type { DepartmentRow } from '../_schemas/admin';
import {
  createDepartmentAction,
  deleteDepartmentAction,
  updateDepartmentAction,
  type ManageState,
} from '../_actions/organization';

function DepartmentForm({
  mode,
  department,
  onDone,
}: {
  mode: 'create' | 'edit';
  department?: DepartmentRow;
  onDone: () => void;
}) {
  const action = mode === 'create' ? createDepartmentAction : updateDepartmentAction;
  const [state, formAction, pending] = useActionState(action, {} as ManageState);

  return (
    <form action={formAction} className="grid gap-3 rounded-lg border bg-muted/30 p-4">
      {mode === 'edit' ? <input type="hidden" name="id" value={department!.id} /> : null}

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="grid gap-1.5">
          <Label htmlFor={`${mode}-code`}>Código</Label>
          <Input
            id={`${mode}-code`}
            name="code"
            defaultValue={department?.code ?? ''}
            disabled={mode === 'edit'}
            required={mode === 'create'}
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor={`${mode}-name`}>Nombre</Label>
          <Input
            id={`${mode}-name`}
            name="name"
            defaultValue={department?.name ?? ''}
            required
          />
        </div>
      </div>

      <div className="grid gap-1.5">
        <Label htmlFor={`${mode}-description`}>Descripción</Label>
        <Textarea
          id={`${mode}-description`}
          name="description"
          defaultValue={department?.description ?? ''}
          className="min-h-14"
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="grid gap-1.5">
          <Label htmlFor={`${mode}-hours`}>Horas diarias</Label>
          <Input
            id={`${mode}-hours`}
            name="defaultDailyHours"
            type="number"
            step="0.5"
            min="1"
            max="24"
            defaultValue={department?.defaultDailyHours ?? 8}
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor={`${mode}-threshold`}>Umbral de alerta (días)</Label>
          <Input
            id={`${mode}-threshold`}
            name="highBalanceAlertThreshold"
            type="number"
            step="0.5"
            min="0.5"
            max="100"
            defaultValue={department?.highBalanceAlertThreshold ?? 5}
          />
        </div>
      </div>

      {state.error ? <p className="text-sm text-destructive">{state.error}</p> : null}

      <div className="flex gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? 'Guardando…' : mode === 'create' ? 'Crear' : 'Guardar'}
        </Button>
        <Button type="button" variant="ghost" onClick={onDone}>
          Cancelar
        </Button>
      </div>
    </form>
  );
}

export function DepartmentsManagement({ departments }: { departments: DepartmentRow[] }) {
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteState, deleteAction, deletePending] = useActionState(
    deleteDepartmentAction,
    {} as ManageState,
  );

  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between space-y-0">
        <div>
          <CardTitle>Departamentos</CardTitle>
          <CardDescription>Agregar, editar y eliminar departamentos.</CardDescription>
        </div>
        <Button size="sm" onClick={() => setCreating((v) => !v)}>
          {creating ? 'Cerrar' : 'Agregar departamento'}
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        {creating ? (
          <DepartmentForm mode="create" onDone={() => setCreating(false)} />
        ) : null}

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Código</TableHead>
              <TableHead>Nombre</TableHead>
              <TableHead className="text-right">Horas/día</TableHead>
              <TableHead className="text-right">Umbral</TableHead>
              <TableHead>Responsables</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {departments.map((d) => (
              <TableRow key={d.id} className={editingId === d.id ? 'align-top' : ''}>
                {editingId === d.id ? (
                  <TableCell colSpan={7}>
                    <DepartmentForm mode="edit" department={d} onDone={() => setEditingId(null)} />
                  </TableCell>
                ) : (
                  <>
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
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button size="sm" variant="ghost" onClick={() => setEditingId(d.id)}>
                          Editar
                        </Button>
                        {deletingId === d.id ? (
                          <div className="flex flex-col items-end gap-1">
                            <form action={deleteAction} className="flex gap-1">
                              <input type="hidden" name="id" value={d.id} />
                              <Button
                                type="submit"
                                size="sm"
                                variant="destructive"
                                disabled={deletePending}
                              >
                                {deletePending ? 'Eliminando…' : 'Confirmar'}
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                onClick={() => setDeletingId(null)}
                              >
                                Cancelar
                              </Button>
                            </form>
                            {deleteState.error ? (
                              <span className="max-w-[16rem] text-right text-xs text-destructive">
                                {deleteState.error}
                              </span>
                            ) : null}
                          </div>
                        ) : (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-destructive"
                            onClick={() => setDeletingId(d.id)}
                          >
                            Eliminar
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
