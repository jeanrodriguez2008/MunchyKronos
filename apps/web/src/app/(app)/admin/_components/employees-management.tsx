'use client';

import { useActionState, useRef, useState } from 'react';
import { Download, Upload } from 'lucide-react';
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
import { Select } from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { downloadCsv, parseCsv } from '@/lib/csv';
import type { AdminEmployeeRow, BulkEmployee, DepartmentRow, PositionRow } from '../_schemas/admin';
import {
  bulkCreateEmployeesAction,
  bulkEmployeeSchema,
  createEmployeeAction,
  deleteEmployeeAction,
  updateEmployeeAction,
  type ManageState,
} from '../_actions/organization';

const EMPLOYMENT_LABELS: Record<string, string> = {
  FIJO: 'Fijo',
  CONTRATADO: 'Contratado',
};

function EmployeeForm({
  mode,
  employee,
  departments,
  positions,
  onDone,
}: {
  mode: 'create' | 'edit';
  employee?: AdminEmployeeRow;
  departments: DepartmentRow[];
  positions: PositionRow[];
  onDone: () => void;
}) {
  const action = mode === 'create' ? createEmployeeAction : updateEmployeeAction;
  const [state, formAction, pending] = useActionState(action, {} as ManageState);

  return (
    <form action={formAction} className="grid gap-3 rounded-lg border bg-muted/30 p-4">
      {mode === 'edit' ? <input type="hidden" name="id" value={employee!.id} /> : null}

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="grid gap-1.5">
          <Label>Código</Label>
          <Input name="employeeCode" defaultValue={employee?.employeeCode ?? ''} required />
        </div>
        <div className="grid gap-1.5">
          <Label>Cédula</Label>
          <Input name="nationalId" defaultValue={employee?.nationalId ?? ''} required />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="grid gap-1.5">
          <Label>Nombre</Label>
          <Input name="firstName" defaultValue={employee?.firstName ?? ''} required />
        </div>
        <div className="grid gap-1.5">
          <Label>Apellido</Label>
          <Input name="lastName" defaultValue={employee?.lastName ?? ''} required />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="grid gap-1.5">
          <Label>Fecha de contratación</Label>
          <Input
            name="hireDate"
            type="date"
            defaultValue={employee?.hireDate ? employee.hireDate.slice(0, 10) : ''}
            required
          />
        </div>
        <div className="grid gap-1.5">
          <Label>Tipo de empleo</Label>
          <Select name="employmentType" defaultValue={employee?.employmentType ?? 'FIJO'}>
            <option value="FIJO">Fijo</option>
            <option value="CONTRATADO">Contratado</option>
          </Select>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="grid gap-1.5">
          <Label>Departamento</Label>
          <Select name="departmentId" required defaultValue={employee?.departmentId ?? ''}>
            <option value="" disabled>
              Selecciona…
            </option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </Select>
        </div>
        <div className="grid gap-1.5">
          <Label>Cargo</Label>
          <Select name="positionId" required defaultValue={employee?.positionId ?? ''}>
            <option value="" disabled>
              Selecciona…
            </option>
            {positions.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </Select>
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

const TEMPLATE_HEADERS = [
  'codigo',
  'cedula',
  'nombre',
  'apellido',
  'departamento',
  'cargo',
  'fechaContratacion',
  'tipoEmpleo',
];

export function EmployeesManagement({
  employees,
  departments,
  positions,
}: {
  employees: AdminEmployeeRow[];
  departments: DepartmentRow[];
  positions: PositionRow[];
}) {
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [bulkResult, setBulkResult] = useState<{ success?: string; errors?: string[]; error?: string } | null>(null);
  const [bulkBusy, setBulkBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [, deleteAction, deletePending] = useActionState(deleteEmployeeAction, {} as ManageState);

  function downloadTemplate() {
    downloadCsv('plantilla_trabajadores.csv', [
      TEMPLATE_HEADERS,
      ['MK-0002', 'V-12345678', 'Juan', 'Pérez', 'Producción y Empaque', 'Operador de Planta', '2026-01-15', 'FIJO'],
    ]);
  }

  async function handleBulkFile(file: File) {
    setBulkBusy(true);
    setBulkResult(null);
    try {
      const rows = parseCsv(await file.text());
      if (rows.length < 2) {
        setBulkResult({ error: 'El archivo está vacío o no tiene filas de datos.' });
        return;
      }
      const header = rows[0].map((h) => h.toLowerCase().trim());
      const employeesToCreate: BulkEmployee[] = [];
      const errors: string[] = [];

      for (let i = 1; i < rows.length; i++) {
        const row = rows[i];
        const map: Record<string, string> = {};
        header.forEach((h, idx) => (map[h] = row[idx] ?? ''));

        const dept = departments.find(
          (d) => d.name.toLowerCase() === (map['departamento'] ?? '').toLowerCase(),
        );
        const pos = positions.find(
          (p) => p.name.toLowerCase() === (map['cargo'] ?? '').toLowerCase(),
        );
        if (!dept) {
          errors.push(`Fila ${i + 1}: departamento no encontrado "${map['departamento']}"`);
          continue;
        }
        if (!pos) {
          errors.push(`Fila ${i + 1}: cargo no encontrado "${map['cargo']}"`);
          continue;
        }

        const parsed = bulkEmployeeSchema.safeParse({
          employeeCode: map['codigo'],
          nationalId: map['cedula'],
          firstName: map['nombre'],
          lastName: map['apellido'],
          hireDate: map['fechacontratacion'],
          departmentId: dept.id,
          positionId: pos.id,
          employmentType: (map['tipoempleo'] ?? 'FIJO').toUpperCase(),
        });

        if (!parsed.success) {
          errors.push(
            `Fila ${i + 1} (${map['codigo'] ?? '?'}): ${parsed.error.issues[0]?.message}`,
          );
          continue;
        }
        employeesToCreate.push(parsed.data);
      }

      if (employeesToCreate.length === 0) {
        setBulkResult({ errors: ['No se pudo procesar ninguna fila válida.', ...errors] });
        return;
      }

      const result = await bulkCreateEmployeesAction(employeesToCreate);
      setBulkResult({
        success: result.success,
        errors: result.errors?.length ? [...(result.errors ?? [])] : errors,
        error: result.error,
      });
    } catch (e) {
      setBulkResult({ error: e instanceof Error ? e.message : 'Error al procesar el archivo.' });
    } finally {
      setBulkBusy(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between space-y-0">
        <div>
          <CardTitle>Trabajadores</CardTitle>
          <CardDescription>Agregar, editar, eliminar y cargar trabajadores masivamente.</CardDescription>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={downloadTemplate}>
            <Download className="size-4" />
            Descargar plantilla
          </Button>
          <Button size="sm" variant="outline" onClick={() => fileRef.current?.click()} disabled={bulkBusy}>
            <Upload className="size-4" />
            {bulkBusy ? 'Cargando…' : 'Carga masiva'}
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleBulkFile(file);
            }}
          />
          <Button size="sm" onClick={() => setCreating((v) => !v)}>
            {creating ? 'Cerrar' : 'Agregar trabajador'}
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {creating ? (
          <EmployeeForm
            mode="create"
            departments={departments}
            positions={positions}
            onDone={() => setCreating(false)}
          />
        ) : null}

        {bulkResult ? (
          <div className="rounded-lg border bg-muted/30 p-3 text-sm">
            {bulkResult.success ? (
              <p className="font-medium text-emerald-700">{bulkResult.success}</p>
            ) : null}
            {bulkResult.error ? <p className="text-destructive">{bulkResult.error}</p> : null}
            {bulkResult.errors && bulkResult.errors.length > 0 ? (
              <ul className="mt-1 list-inside list-disc text-destructive">
                {bulkResult.errors.map((e, i) => (
                  <li key={i}>{e}</li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Código</TableHead>
              <TableHead>Nombre</TableHead>
              <TableHead>Cédula</TableHead>
              <TableHead>Departamento</TableHead>
              <TableHead>Cargo</TableHead>
              <TableHead>Tipo</TableHead>
              <TableHead className="text-right">Saldo comp.</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {employees.map((e) => (
              <TableRow key={e.id} className={editingId === e.id ? 'align-top' : ''}>
                {editingId === e.id ? (
                  <TableCell colSpan={9}>
                    <EmployeeForm
                      mode="edit"
                      employee={e}
                      departments={departments}
                      positions={positions}
                      onDone={() => setEditingId(null)}
                    />
                  </TableCell>
                ) : (
                  <>
                    <TableCell className="font-medium">{e.employeeCode}</TableCell>
                    <TableCell>
                      {e.firstName} {e.lastName}
                    </TableCell>
                    <TableCell>{e.nationalId}</TableCell>
                    <TableCell>{e.departmentName}</TableCell>
                    <TableCell>{e.positionName}</TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {EMPLOYMENT_LABELS[e.employmentType] ?? e.employmentType}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {e.availableCompensatoryBalance.toLocaleString('es-VE', {
                        maximumFractionDigits: 2,
                      })}
                    </TableCell>
                    <TableCell>
                      {e.isActive ? (
                        <Badge variant="success">Activo</Badge>
                      ) : (
                        <Badge variant="secondary">Inactivo</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button size="sm" variant="ghost" onClick={() => setEditingId(e.id)}>
                          Editar
                        </Button>
                        {deletingId === e.id ? (
                          <form action={deleteAction} className="flex gap-1">
                            <input type="hidden" name="id" value={e.id} />
                            <Button size="sm" variant="destructive" disabled={deletePending}>
                              Confirmar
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
                        ) : (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-destructive"
                            onClick={() => setDeletingId(e.id)}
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
