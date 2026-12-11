import { z } from 'zod';
import { apiFetch } from '@/lib/api';
import { cachedCatalog } from '@/lib/catalog-cache';
import {
  adminEmployeeSchema,
  departmentSchema,
  locationSchema,
  positionSchema,
  userSchema,
  type AdminEmployeeRow,
  type DepartmentRow,
  type LocationRow,
  type PositionRow,
  type UserRow,
} from '../_schemas/admin';

export async function listUsers(): Promise<UserRow[]> {
  const data = await apiFetch<unknown>('/api/v1/users');
  return z.array(userSchema).parse(data);
}

export async function listDepartments(): Promise<DepartmentRow[]> {
  return cachedCatalog('departments', async () => {
    const data = await apiFetch<unknown>('/api/v1/departments');
    return z.array(departmentSchema).parse(data);
  });
}

export async function listPositions(): Promise<PositionRow[]> {
  return cachedCatalog('positions', async () => {
    const data = await apiFetch<unknown>('/api/v1/positions');
    return z.array(positionSchema).parse(data);
  });
}

export async function listLocations(): Promise<LocationRow[]> {
  return cachedCatalog('locations:full', async () => {
    const data = await apiFetch<unknown>('/api/v1/locations');
    return z.array(locationSchema).parse(data);
  });
}

export async function listAdminEmployees(): Promise<AdminEmployeeRow[]> {
  const data = await apiFetch<unknown>('/api/v1/employees');
  return z.array(adminEmployeeSchema).parse(data);
}

export interface AdminEmployeesPage {
  items: AdminEmployeeRow[];
  total: number;
}

export async function listAdminEmployeesPage(
  page = 1,
  pageSize = 20,
): Promise<AdminEmployeesPage> {
  const data = await apiFetch<unknown>(
    `/api/v1/employees/paged?page=${page}&pageSize=${pageSize}`,
  );
  const parsed = z
    .object({ items: z.array(adminEmployeeSchema), total: z.number() })
    .parse(data);
  return parsed;
}
