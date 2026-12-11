import { z } from 'zod';
import { apiFetch } from './api';

export const employeeSchema = z.object({
  id: z.string(),
  employeeCode: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  departmentId: z.string(),
  departmentName: z.string().optional(),
});

export type Employee = z.infer<typeof employeeSchema>;

export async function listEmployees(): Promise<Employee[]> {
  const data = await apiFetch<unknown>('/api/v1/employees?onlyActive=true');
  return z.array(employeeSchema).parse(data);
}

/**
 * Versión ligera para selectores: solo código y nombre.
 * Evita transferir 400+ fichas completas en cada navegación.
 */
export async function listEmployeeOptions(): Promise<Employee[]> {
  const data = await apiFetch<unknown>('/api/v1/employees/options?onlyActive=true');
  return z.array(employeeSchema).parse(data);
}
