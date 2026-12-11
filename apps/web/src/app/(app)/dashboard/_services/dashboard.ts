import { apiFetch } from '@/lib/api';
import { dashboardSummarySchema, type DashboardSummary } from '../_schemas/dashboard';

export interface DashboardFilters {
  from?: string;
  to?: string;
  departmentId?: string;
  locationId?: string;
}

export async function getDashboardSummary(
  filters: DashboardFilters = {},
): Promise<DashboardSummary> {
  const qs = new URLSearchParams();
  if (filters.from) qs.set('from', filters.from);
  if (filters.to) qs.set('to', filters.to);
  if (filters.departmentId) qs.set('departmentId', filters.departmentId);
  if (filters.locationId) qs.set('locationId', filters.locationId);

  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  const data = await apiFetch<unknown>(`/api/v1/dashboard-kpis/summary${suffix}`);
  return dashboardSummarySchema.parse(data);
}
