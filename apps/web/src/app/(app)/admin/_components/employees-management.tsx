'use client';

import { useActionState, useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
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
import { downloadCsv } from '@/lib/csv';
import { parseSpreadsheet } from '@/lib/spreadsheet';
import {
  bulkEmployeeSchema,
  type AdminEmployeeRow,
  type BulkEmployee,
  type DepartmentRow,
  type LocationRow,
  type PositionRow,
} from '../_schemas/admin';
import {
  bulkCreateEmployeesAction,
  createEmployeeAction,
  deleteEmployeeAction,
  updateEmployeeAction,
  type ManageState,
} from '../_actions/organization';

const EMPLOYMENT_LABELS: Record<string, string> = {
  FIJO: 'Fijo',
  CONTRATADO: 'Contratado',
};

const PAYROLL_LABELS: Record<string, string> = {
  CONFIDENCIAL: 'Confidencial',
  MENSUAL: 'Mensual',
  SEMANAL: 'Semanal',
};

const GENDER_LABELS: Record<string, string> = {
  M: 'Masculino',
  F: 'Femenino',
};

function normalizeHeader(raw: string): string {
  return (raw ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

/** Mapea una cabecera (del Excel original o de la plantilla) a una clave canónica. */
function mapHeaderKey(raw: string): string | null {
  const key = normalizeHeader(raw);
  switch (key) {
    case 'ubicacion':
    case 'sede':
    case 'planta':
      return 'ubicacion';
    case 'codigo':
    case 'ficha':
      return 'codigo';
    case 'apellidos':
    case 'apellido':
      return 'apellidos';
    case 'nombres':
    case 'nombre':
      return 'nombres';
    case 'ci':
    case 'cedula':
      return 'cedula';
    case 'sexo':
    case 'genero':
      return 'sexo';
    case 'area':
    case 'departamento':
      return 'area';
    case 'cargo':
    case 'posicion':
    case 'puesto':
      return 'cargo';
    case 'nomina':
      return 'nomina';
    case 'ingreso':
    case 'fechaingreso':
    case 'fechacontratacion':
      return 'ingreso';
    case 'estatus':
    case 'tipoempleo':
    case 'tipo':
      return 'estatus';
    default:
      return null; // fechahoy, anos, meses… se ignoran
  }
}

function normalizeGender(raw: string): 'M' | 'F' | null {
  const v = normalizeHeader(raw);
  if (v === 'm' || v === 'masculino') return 'M';
  if (v === 'f' || v === 'femenino') return 'F';
  return null;
}

function normalizePayroll(raw: string): 'CONFIDENCIAL' | 'MENSUAL' | 'SEMANAL' | null {
  const v = normalizeHeader(raw);
  if (v === 'confidencial') return 'CONFIDENCIAL';
  if (v === 'mensual') return 'MENSUAL';
  if (v === 'semanal') return 'SEMANAL';
  return null;
}

function EmployeeForm({
  mode,
  employee,
  departments,
  positions,
  locations,
  onDone,
}: {
  mode: 'create' | 'edit';
  employee?: AdminEmployeeRow;
  departments: DepartmentRow[];
  positions: PositionRow[];
  locations: LocationRow[];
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

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="grid gap-1.5">
          <Label>Sede / Ubicación</Label>
          <Select name="locationId" defaultValue={employee?.locationId ?? ''}>
            <option value="">—</option>
            {locations.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </Select>
        </div>
        <div className="grid gap-1.5">
          <Label>Sexo</Label>
          <Select name="gender" defaultValue={employee?.gender ?? ''}>
            <option value="">—</option>
            <option value="M">Masculino</option>
            <option value="F">Femenino</option>
          </Select>
        </div>
        <div className="grid gap-1.5">
          <Label>Tipo de nómina</Label>
          <Select name="payrollType" defaultValue={employee?.payrollType ?? ''}>
            <option value="">—</option>
            <option value="CONFIDENCIAL">Confidencial</option>
            <option value="MENSUAL">Mensual</option>
            <option value="SEMANAL">Semanal</option>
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
  'ubicacion',
  'codigo',
  'apellidos',
  'nombres',
  'cedula',
  'sexo',
  'area',
  'cargo',
  'nomina',
  'ingreso',
  'estatus',
];

export function EmployeesManagement({
  employees,
  total,
  page,
  pageSize,
  departments,
  positions,
  locations,
}: {
  employees: AdminEmployeeRow[];
  total: number;
  page: number;
  pageSize: number;
  departments: DepartmentRow[];
  positions: PositionRow[];
  locations: LocationRow[];
}) {
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [bulkResult, setBulkResult] = useState<{ success?: string; errors?: string[]; error?: string } | null>(null);
  const [bulkBusy, setBulkBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [deleteState, deleteAction, deletePending] = useActionState(
    deleteEmployeeAction,
    {} as ManageState,
  );
  const router = useRouter();
  const [navigating, startNavigation] = useTransition();

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pageStart = (currentPage - 1) * pageSize;
  const pageEnd = Math.min(pageStart + pageSize, total);

  function goToPage(target: number) {
    startNavigation(() => {
      router.push(target <= 1 ? '/admin' : `/admin?page=${target}`);
    });
  }

  function downloadTemplate() {
    downloadCsv('plantilla_trabajadores.csv', [
      TEMPLATE_HEADERS,
      [
        'MORITA 01',
        '0001',
        'PEREZ',
        'JUAN',
        '12345678',
        'M',
        'COORDINACION PRODUCCION',
        'OPERADOR(A) PRODUCCION',
        'SEMANAL',
        '2024-01-15',
        'CONTRATADO',
      ],
    ]);
  }

  async function handleBulkFile(file: File) {
    setBulkBusy(true);
    setBulkResult(null);
    try {
      const rows = await parseSpreadsheet(file);
      if (rows.length < 2) {
        setBulkResult({ error: 'El archivo está vacío o no tiene filas de datos.' });
        return;
      }

      const headerKeys = rows[0].map(mapHeaderKey);
      const employeesToCreate: BulkEmployee[] = [];
      const errors: string[] = [];

      for (let i = 1; i < rows.length; i++) {
        const row = rows[i];
        const map: Record<string, string> = {};
        headerKeys.forEach((key, idx) => {
          if (key) map[key] = (row[idx] ?? '').trim();
        });

        const parsed = bulkEmployeeSchema.safeParse({
          employeeCode: map['codigo'],
          nationalId: map['cedula'],
          firstName: map['nombres'],
          lastName: map['apellidos'],
          hireDate: map['ingreso'],
          employmentType: (map['estatus'] ?? 'FIJO').toUpperCase(),
          gender: normalizeGender(map['sexo']),
          payrollType: normalizePayroll(map['nomina']),
          departmentName: map['area'],
          positionName: map['cargo'],
          locationName: map['ubicacion'],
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
            accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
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
            locations={locations}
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
              <TableHead>Sede</TableHead>
              <TableHead>Departamento</TableHead>
              <TableHead>Cargo</TableHead>
              <TableHead>Tipo</TableHead>
              <TableHead>Nómina</TableHead>
              <TableHead>Sexo</TableHead>
              <TableHead>Antigüedad</TableHead>
              <TableHead className="text-right">Saldo comp.</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {employees.length === 0 ? (
              <TableRow>
                <TableCell colSpan={13} className="py-6 text-center text-muted-foreground">
                  No hay trabajadores registrados.
                </TableCell>
              </TableRow>
            ) : null}
            {employees.map((e) => (
              <TableRow key={e.id} className={editingId === e.id ? 'align-top' : ''}>
                {editingId === e.id ? (
                  <TableCell colSpan={13}>
                    <EmployeeForm
                      mode="edit"
                      employee={e}
                      departments={departments}
                      positions={positions}
                      locations={locations}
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
                    <TableCell>{e.locationName ?? '—'}</TableCell>
                    <TableCell>{e.departmentName}</TableCell>
                    <TableCell>{e.positionName}</TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {EMPLOYMENT_LABELS[e.employmentType] ?? e.employmentType}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {e.payrollType ? (PAYROLL_LABELS[e.payrollType] ?? e.payrollType) : '—'}
                    </TableCell>
                    <TableCell>{e.gender ? (GENDER_LABELS[e.gender] ?? e.gender) : '—'}</TableCell>
                    <TableCell>
                      {e.yearsOfService}a {e.monthsOfService}m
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
                          <div className="flex flex-col items-end gap-1">
                            <form action={deleteAction} className="flex gap-1">
                              <input type="hidden" name="id" value={e.id} />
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

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">
            Mostrando {total === 0 ? 0 : pageStart + 1}–{pageEnd} de {total}{' '}
            trabajadores
          </p>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={currentPage <= 1 || navigating}
              onClick={() => goToPage(currentPage - 1)}
            >
              Anterior
            </Button>
            <span className="text-sm text-muted-foreground">
              Página {currentPage} de {totalPages}
            </span>
            <Button
              size="sm"
              variant="outline"
              disabled={currentPage >= totalPages || navigating}
              onClick={() => goToPage(currentPage + 1)}
            >
              Siguiente
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
