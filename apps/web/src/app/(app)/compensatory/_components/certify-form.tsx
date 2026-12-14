'use client';

import { useActionState } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Combobox } from '@/components/ui/combobox';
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
import { Textarea } from '@/components/ui/textarea';
import { certifyAction, type CertifyState } from '../_actions/certify';
import type { Employee } from '../_schemas/compensatory';

const initialState: CertifyState = {};

export function CertifyForm({ employees }: { employees: Employee[] }) {
  const [state, formAction, pending] = useActionState(certifyAction, initialState);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Certificar trabajo de fin de semana / feriado</CardTitle>
        <CardDescription>Genera saldo compensatorio a favor del trabajador.</CardDescription>
      </CardHeader>
      <CardContent>
        <form action={formAction} className="grid gap-4">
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

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="workDate">Fecha</Label>
              <Input id="workDate" name="workDate" type="date" required />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="dayType">Tipo de día</Label>
              <Select id="dayType" name="dayType" required defaultValue="SATURDAY">
                <option value="SATURDAY">Sábado</option>
                <option value="SUNDAY">Domingo</option>
                <option value="HOLIDAY">Feriado</option>
              </Select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="shiftDuration">Jornada</Label>
              <Select id="shiftDuration" name="shiftDuration" required defaultValue="FULL_DAY">
                <option value="FULL_DAY">Jornada completa (+1.0 día)</option>
                <option value="HALF_DAY">Media jornada (+0.5 día)</option>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="hoursWorked">Horas trabajadas (opcional)</Label>
              <Input
                id="hoursWorked"
                name="hoursWorked"
                type="number"
                step="0.5"
                min="0.5"
                max="24"
              />
            </div>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="justification">Justificación</Label>
            <Textarea
              id="justification"
              name="justification"
              required
              placeholder="Detalle la labor realizada…"
            />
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
                Certificando…
              </>
            ) : (
              'Certificar'
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
