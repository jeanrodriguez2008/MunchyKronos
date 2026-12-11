import { z } from 'zod';
import { apiFetch } from '@/lib/api';
import { leaveSchema, type Leave } from '../_schemas/absences';

export interface LeaveFilters {
  employeeId?: string;
  status?: string;
  from?: string;
  to?: string;
  locationId?: string;
}

export async function listLeaves(filters: LeaveFilters = {}): Promise<Leave[]> {
  const qs = new URLSearchParams();
  if (filters.employeeId) qs.set('employeeId', filters.employeeId);
  if (filters.status) qs.set('status', filters.status);
  if (filters.from) qs.set('from', filters.from);
  if (filters.to) qs.set('to', filters.to);
  if (filters.locationId) qs.set('locationId', filters.locationId);
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  const data = await apiFetch<unknown>(`/api/v1/leaves-absences${suffix}`);
  return z.array(leaveSchema).parse(data);
}
