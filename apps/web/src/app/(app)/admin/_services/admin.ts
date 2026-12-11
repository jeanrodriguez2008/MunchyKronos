import { z } from 'zod';
import { apiFetch } from '@/lib/api';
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
  const data = await apiFetch<unknown>('/api/v1/departments');
  return z.array(departmentSchema).parse(data);
}

export async function listPositions(): Promise<PositionRow[]> {
  const data = await apiFetch<unknown>('/api/v1/positions');
  return z.array(positionSchema).parse(data);
}

export async function listLocations(): Promise<LocationRow[]> {
  const data = await apiFetch<unknown>('/api/v1/locations');
  return z.array(locationSchema).parse(data);
}

export async function listAdminEmployees(): Promise<AdminEmployeeRow[]> {
  const data = await apiFetch<unknown>('/api/v1/employees');
  return z.array(adminEmployeeSchema).parse(data);
}
