'use client';

import { useActionState } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Combobox } from '@/components/ui/combobox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import type { Employee } from '@/lib/employees';
import { unplannedAction, type UnplannedState } from '../_actions/unplanned';

const initialState: UnplannedState = {};

export function UnplannedForm({ employees }: { employees: Employee[] }) {
  const [state, action, pending] = useActionState(unplannedAction, initialState);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Registrar inasistencia no planificada</CardTitle>
        <CardDescription>Ausencias injustificadas o reposos médicos de tu personal.</CardDescription>
      </CardHeader>
      <CardContent>
        <form action={action} className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="employeeId">Trabajador</Label>
            <Combobox
              id="employeeId"
              name="employeeId"
              required
              placeholder="Buscar por ficha, nombre o departamento…"
              options={employees.map((e) => ({
                value: e.id,
                label: `${e.employeeCode} — ${e.firstName} ${e.lastName}`,
                keywords: e.departmentName,
                hint: e.departmentName ?? 'Sin departamento',
              }))}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="classification">Clasificación</Label>
            <Select
              id="classification"
              name="classification"
              required
              defaultValue="AUSENCIA_INJUSTIFICADA"
            >
              <option value="AUSENCIA_INJUSTIFICADA">Ausencia injustificada</option>
              <option value="REPOSO_MEDICO">Reposo médico</option>
            </Select>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="startDate">Desde</Label>
              <Input id="startDate" name="startDate" type="date" required />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="endDate">Hasta</Label>
              <Input id="endDate" name="endDate" type="date" required />
            </div>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="durationType">Jornada</Label>
            <Select id="durationType" name="durationType" required defaultValue="FULL_DAY">
              <option value="FULL_DAY">Día completo</option>
              <option value="HALF_DAY">Media jornada</option>
            </Select>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="reasonCategory">Motivo</Label>
            <Select id="reasonCategory" name="reasonCategory" required defaultValue="INASISTENCIA_SIN_AVISO">
              <option value="INASISTENCIA_SIN_AVISO">Inasistencia sin aviso</option>
              <option value="REPOSO_MEDICO">Reposo médico</option>
              <option value="OTRO">Otro</option>
            </Select>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="reasonDetail">Detalle</Label>
            <Textarea id="reasonDetail" name="reasonDetail" required placeholder="Describe la situación…" />
          </div>

          {state.error ? (
            <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {state.error}
            </p>
          ) : null}
          {state.success ? (
            <p className="rounded-md bg-emerald-100 px-3 py-2 text-sm text-emerald-800">
              {state.success}
            </p>
          ) : null}

          <Button type="submit" disabled={pending}>
            {pending ? (
              <>
                <Loader2 className="animate-spin" />
                Registrando…
              </>
            ) : (
              'Registrar'
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
