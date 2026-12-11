'use client';

import { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import type { DashboardSummary } from '../_schemas/dashboard';
import { formatDays, formatPct } from './format';

/** Normaliza un texto para búsquedas sin distinguir acentos ni mayúsculas. */
function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function DepartmentTable({ summary }: { summary: DashboardSummary }) {
  const [query, setQuery] = useState('');

  const absenteeism = summary.absenteeism.byDepartment;
  const compMap = new Map(
    summary.compensatoryLiability.byDepartment.map((c) => [c.departmentId, c]),
  );

  const filtered = useMemo(() => {
    const q = normalize(query);
    if (!q) return absenteeism;

    const matches = absenteeism.filter((d) => {
      const name = normalize(d.departmentName);
      const code = normalize(d.departmentCode);
      return name.includes(q) || code.includes(q);
    });

    // Los que empiezan por la búsqueda se muestran primero (más directos).
    return [...matches].sort((a, b) => {
      const aStart = normalize(a.departmentName).startsWith(q) ? 0 : 1;
      const bStart = normalize(b.departmentName).startsWith(q) ? 0 : 1;
      return aStart - bStart || a.departmentName.localeCompare(b.departmentName);
    });
  }, [absenteeism, query]);

  return (
    <Card>
      <CardHeader className="gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-1">
            <CardTitle>Resumen por departamento</CardTitle>
            <CardDescription>Ausentismo y pasivo laboral de compensatorios</CardDescription>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar departamento…"
              className="h-9 pl-8 pr-8"
              aria-label="Buscar departamento por nombre o código"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground"
                aria-label="Limpiar búsqueda"
              >
                <X className="size-4" />
              </button>
            ) : null}
          </div>
        </div>
        {query ? (
          <p className="text-xs text-muted-foreground">
            {filtered.length} {filtered.length === 1 ? 'departamento' : 'departamentos'} que
            coinciden con «{query.trim()}» de {absenteeism.length} en total.
          </p>
        ) : null}
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Departamento</TableHead>
              <TableHead className="text-right">Empleados</TableHead>
              <TableHead className="text-right">Ausentismo</TableHead>
              <TableHead className="text-right">Permisos (días)</TableHead>
              <TableHead className="text-right">Comp. generados</TableHead>
              <TableHead className="text-right">Comp. pendientes</TableHead>
              <TableHead className="text-right">Alerta</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="py-8 text-center text-muted-foreground">
                  No se encontró ningún departamento con «{query.trim()}».
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((d) => {
                const c = compMap.get(d.departmentId);
                return (
                  <TableRow key={d.departmentId}>
                    <TableCell className="font-medium">
                      {d.departmentName}
                      <span className="ml-2 text-xs text-muted-foreground">{d.departmentCode}</span>
                    </TableCell>
                    <TableCell className="text-right">{d.activeEmployees}</TableCell>
                    <TableCell className="text-right">{formatPct(d.absenteeismRatePct)}</TableCell>
                    <TableCell className="text-right">{formatDays(d.personalLeaveDays)}</TableCell>
                    <TableCell className="text-right">{formatDays(c?.generatedDays ?? 0)}</TableCell>
                    <TableCell className="text-right">
                      {formatDays(c?.pendingBalanceDays ?? 0)}
                    </TableCell>
                    <TableCell className="text-right">
                      {c?.isHighAccumulationAlert ? (
                        <Badge variant="warning">Alta acumulación</Badge>
                      ) : (
                        <Badge variant="outline">OK</Badge>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
