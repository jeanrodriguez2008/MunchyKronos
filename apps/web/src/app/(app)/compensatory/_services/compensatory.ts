import { z } from 'zod';
import { apiFetch } from '@/lib/api';
import {
  balanceWithLedgerSchema,
  departmentSummarySchema,
  employeeSchema,
  workRecordSchema,
  type Balance,
  type DepartmentSummary,
  type Employee,
  type WorkRecord,
} from '../_schemas/compensatory';

export interface RecordFilters {
  employeeId?: string;
  status?: 'CERTIFIED' | 'VOIDED';
  from?: string;
  to?: string;
  locationId?: string;
}

export async function listWorkRecords(filters: RecordFilters = {}): Promise<WorkRecord[]> {
  const qs = new URLSearchParams();
  if (filters.employeeId) qs.set('employeeId', filters.employeeId);
  if (filters.status) qs.set('status', filters.status);
  if (filters.from) qs.set('from', filters.from);
  if (filters.to) qs.set('to', filters.to);
  if (filters.locationId) qs.set('locationId', filters.locationId);
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  const data = await apiFetch<unknown>(`/api/v1/compensatory-days/records${suffix}`);
  return z.array(workRecordSchema).parse(data);
}

export async function getBalance(employeeId: string): Promise<Balance> {
  const data = await apiFetch<unknown>(`/api/v1/compensatory-days/balance/${employeeId}`);
  const parsed = balanceWithLedgerSchema.parse(data);
  return parsed.balance;
}

export async function listEmployees(): Promise<Employee[]> {
  const data = await apiFetch<unknown>('/api/v1/employees/options?onlyActive=true');
  return z.array(employeeSchema).parse(data);
}

export async function getDepartmentSummary(locationId?: string): Promise<DepartmentSummary> {
  const params = new URLSearchParams({ workersLimit: '12' });
  if (locationId) params.set('locationId', locationId);
  const data = await apiFetch<unknown>(
    `/api/v1/compensatory-days/department-summary?${params.toString()}`,
  );
  return departmentSummarySchema.parse(data);
}

/**
 * Solo los contadores que usa el banner global (sin cargar la lista de
 * 400+ trabajadores en cada pantalla).
 */
export async function getDepartmentSummaryCounts(): Promise<{
  pendingEnjoymentCount: number;
  overdueCount: number;
}> {
  const data = await apiFetch<unknown>(
    '/api/v1/compensatory-days/department-summary?countsOnly=true',
  );
  return z
    .object({ pendingEnjoymentCount: z.number(), overdueCount: z.number() })
    .parse(data);
}
