'use client';

import { useActionState, useState } from 'react';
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
import { submitLeaveAction, type SubmitState } from '../_actions/submit';

const initialState: SubmitState = {};

const REASON_OPTIONS: Array<[string, string]> = [
  ['DISFRUTE_COMPENSATORIO', 'Disfrute compensatorio'],
  ['DILIGENCIA_BANCARIA', 'Diligencia bancaria'],
  ['TRAMITE_LEGAL', 'Trámite legal'],
  ['CITA_MEDICA', 'Cita médica'],
  ['ASUNTO_FAMILIAR', 'Asunto familiar'],
  ['ESTUDIOS', 'Estudios'],
  ['OTRO', 'Otro'],
];

export function SubmitForm({
  employees,
  canSelectEmployee,
  canOverride,
}: {
  employees: Employee[];
  canSelectEmployee: boolean;
  canOverride: boolean;
}) {
  const [state, action, pending] = useActionState(submitLeaveAction, initialState);
  const [duration, setDuration] = useState('FULL_DAY');
  const [classification, setClassification] = useState('PERMISO_PERSONAL_REMUNERADO');

  return (
    <Card>
      <CardHeader>
        <CardTitle>Solicitar permiso</CardTitle>
        <CardDescription>Diligencias personales o disfrute de días compensatorios.</CardDescription>
      </CardHeader>
      <CardContent>
        <form action={action} className="grid gap-4">
          {canSelectEmployee ? (
            <div className="grid gap-2">
              <Label htmlFor="employeeId">Trabajador (opcional)</Label>
              <Combobox
                id="employeeId"
                name="employeeId"
                defaultValue=""
                placeholder="Buscar por ficha, nombre o departamento…"
                emptyOption={{ value: '', label: 'Mi propia ficha' }}
                options={employees.map((e) => ({
                  value: e.id,
                  label: `${e.employeeCode} — ${e.firstName} ${e.lastName}`,
                  keywords: e.departmentName,
                  hint: e.departmentName ?? 'Sin departamento',
                }))}
              />
            </div>
          ) : null}

          <div className="grid gap-2">
            <Label htmlFor="classification">Tipo de solicitud</Label>
            <Select
              id="classification"
              name="classification"
              required
              defaultValue="PERMISO_PERSONAL_REMUNERADO"
              onChange={(e) => setClassification(e.target.value)}
            >
              <option value="COMPENSATORIO_DISFRUTADO">Disfrute de compensatorio</option>
              <option value="PERMISO_PERSONAL_REMUNERADO">Permiso personal (remunerado)</option>
              <option value="PERMISO_PERSONAL_NO_REMUNERADO">
                Permiso personal (no remunerado)
              </option>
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
            <Select
              id="durationType"
              name="durationType"
              required
              defaultValue="FULL_DAY"
              onChange={(e) => setDuration(e.target.value)}
            >
              <option value="FULL_DAY">Día completo</option>
              <option value="HALF_DAY">Media jornada</option>
              <option value="HOURLY">Por horas</option>
            </Select>
          </div>

          {duration === 'HOURLY' ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="startTime">Hora inicio</Label>
                <Input id="startTime" name="startTime" type="time" />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="endTime">Hora fin</Label>
                <Input id="endTime" name="endTime" type="time" />
              </div>
            </div>
          ) : null}

          <div className="grid gap-2">
            <Label htmlFor="reasonCategory">Motivo</Label>
            <Select
              id="reasonCategory"
              name="reasonCategory"
              required
              defaultValue="DILIGENCIA_BANCARIA"
            >
              {REASON_OPTIONS.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="reasonDetail">Detalle</Label>
            <Textarea id="reasonDetail" name="reasonDetail" required placeholder="Describe el motivo…" />
          </div>

          {canOverride && classification === 'COMPENSATORIO_DISFRUTADO' ? (
            <div className="grid gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3">
              <Label htmlFor="overrideReason" className="text-amber-900">
                Motivo de excepción (solo si supera los 5 días hábiles)
              </Label>
              <Textarea
                id="overrideReason"
                name="overrideReason"
                placeholder="Justifica por qué se autoriza el disfrute fuera del plazo…"
                className="bg-white"
              />
              <p className="text-xs text-amber-800">
                Como administrador puedes autorizar el disfrute vencido indicando el motivo.
              </p>
            </div>
          ) : null}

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
                Enviando…
              </>
            ) : (
              'Enviar solicitud'
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
