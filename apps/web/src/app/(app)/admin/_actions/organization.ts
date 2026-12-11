'use server';

import { revalidatePath } from 'next/cache';
import { apiFetch, getApiErrorMessage } from '@/lib/api';
import { invalidateCatalogCache } from '@/lib/catalog-cache';
import {
  departmentFormSchema,
  employeeFormSchema,
  type BulkEmployee,
} from '../_schemas/admin';

export interface ManageState {
  error?: string;
  success?: string;
}

// ============================================
// DEPARTAMENTOS
// ============================================

export async function createDepartmentAction(
  _prev: ManageState,
  formData: FormData,
): Promise<ManageState> {
  const parsed = departmentFormSchema.safeParse({
    code: formData.get('code'),
    name: formData.get('name'),
    description: formData.get('description'),
    defaultDailyHours: formData.get('defaultDailyHours') || undefined,
    highBalanceAlertThreshold: formData.get('highBalanceAlertThreshold') || undefined,
  });

  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  try {
    await apiFetch('/api/v1/departments', {
      method: 'POST',
      body: JSON.stringify(parsed.data),
    });
  } catch (e) {
    return { error: getApiErrorMessage(e) };
  }

  revalidatePath('/admin');
  invalidateCatalogCache();
  return { success: 'Departamento creado.' };
}

export async function updateDepartmentAction(
  _prev: ManageState,
  formData: FormData,
): Promise<ManageState> {
  const id = formData.get('id');
  const parsed = departmentFormSchema
    .omit({ code: true })
    .safeParse({
      name: formData.get('name'),
      description: formData.get('description'),
      defaultDailyHours: formData.get('defaultDailyHours') || undefined,
      highBalanceAlertThreshold: formData.get('highBalanceAlertThreshold') || undefined,
    });

  if (typeof id !== 'string' || !id || !parsed.success) {
    return { error: parsed.success ? 'Departamento no especificado.' : parsed.error.issues[0]?.message };
  }

  try {
    await apiFetch(`/api/v1/departments/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(parsed.data),
    });
  } catch (e) {
    return { error: getApiErrorMessage(e) };
  }

  revalidatePath('/admin');
  invalidateCatalogCache();
  return { success: 'Departamento actualizado.' };
}

export async function deleteDepartmentAction(
  _prev: ManageState,
  formData: FormData,
): Promise<ManageState> {
  const id = formData.get('id');
  if (typeof id !== 'string' || !id) return { error: 'Departamento no especificado.' };

  try {
    await apiFetch(`/api/v1/departments/${id}`, { method: 'DELETE' });
  } catch (e) {
    return { error: getApiErrorMessage(e) };
  }

  revalidatePath('/admin');
  invalidateCatalogCache();
  return { success: 'Departamento eliminado.' };
}

// ============================================
// TRABAJADORES
// ============================================

function buildEmployeePayload(formData: FormData) {
  return {
    employeeCode: formData.get('employeeCode'),
    nationalId: formData.get('nationalId'),
    firstName: formData.get('firstName'),
    lastName: formData.get('lastName'),
    hireDate: formData.get('hireDate'),
    departmentId: formData.get('departmentId'),
    positionId: formData.get('positionId'),
    locationId: formData.get('locationId') || null,
    employmentType: formData.get('employmentType'),
    gender: formData.get('gender') || null,
    payrollType: formData.get('payrollType') || null,
  };
}

export async function createEmployeeAction(
  _prev: ManageState,
  formData: FormData,
): Promise<ManageState> {
  const parsed = employeeFormSchema.safeParse(buildEmployeePayload(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  try {
    await apiFetch('/api/v1/employees', {
      method: 'POST',
      body: JSON.stringify(parsed.data),
    });
  } catch (e) {
    return { error: getApiErrorMessage(e) };
  }

  revalidatePath('/admin');
  return { success: 'Trabajador creado.' };
}

export async function updateEmployeeAction(
  _prev: ManageState,
  formData: FormData,
): Promise<ManageState> {
  const id = formData.get('id');
  const parsed = employeeFormSchema.safeParse(buildEmployeePayload(formData));
  if (typeof id !== 'string' || !id || !parsed.success) {
    return { error: parsed.success ? 'Trabajador no especificado.' : parsed.error.issues[0]?.message };
  }

  try {
    await apiFetch(`/api/v1/employees/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(parsed.data),
    });
  } catch (e) {
    return { error: getApiErrorMessage(e) };
  }

  revalidatePath('/admin');
  return { success: 'Trabajador actualizado.' };
}

export async function deleteEmployeeAction(
  _prev: ManageState,
  formData: FormData,
): Promise<ManageState> {
  const id = formData.get('id');
  if (typeof id !== 'string' || !id) return { error: 'Trabajador no especificado.' };

  try {
    await apiFetch(`/api/v1/employees/${id}`, { method: 'DELETE' });
  } catch (e) {
    return { error: getApiErrorMessage(e) };
  }

  revalidatePath('/admin');
  return { success: 'Trabajador eliminado.' };
}

export async function bulkCreateEmployeesAction(employees: BulkEmployee[]) {
  try {
    const result = await apiFetch<{ message: string; created: number; errors: string[] }>(
      '/api/v1/employees/bulk',
      {
        method: 'POST',
        body: JSON.stringify({ employees }),
      },
    );
    revalidatePath('/admin');
    invalidateCatalogCache();
    return { success: result.message, errors: result.errors };
  } catch (e) {
    return { error: getApiErrorMessage(e) };
  }
}
