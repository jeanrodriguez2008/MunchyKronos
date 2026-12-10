import { z } from 'zod';
import { apiFetch } from '@/lib/api';
import {
  adminEmployeeSchema,
  auditLogSchema,
  departmentSchema,
  userSchema,
  type AdminEmployeeRow,
  type AuditLogRow,
  type DepartmentRow,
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

export async function listAdminEmployees(): Promise<AdminEmployeeRow[]> {
  const data = await apiFetch<unknown>('/api/v1/employees');
  return z.array(adminEmployeeSchema).parse(data);
}

export async function listAuditLogs(): Promise<AuditLogRow[]> {
  const data = await apiFetch<{ items: unknown[]; total: number }>('/api/v1/audit-logs');
  return z.array(auditLogSchema).parse(data.items);
}
