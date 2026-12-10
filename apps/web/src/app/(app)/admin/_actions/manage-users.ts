'use server';

import { revalidatePath } from 'next/cache';
import { apiFetch, getApiErrorMessage } from '@/lib/api';
import {
  resetUserPasswordSchema,
  updateUserRoleSchema,
  updateUserStatusSchema,
} from '../_schemas/admin';

export interface ManageState {
  error?: string;
  success?: string;
}

export async function updateUserStatusAction(
  _prev: ManageState,
  formData: FormData,
): Promise<ManageState> {
  const userId = formData.get('userId');
  const parsed = updateUserStatusSchema.safeParse({ status: formData.get('status') });

  if (typeof userId !== 'string' || !userId || !parsed.success) {
    return { error: 'Datos inválidos.' };
  }

  try {
    await apiFetch(`/api/v1/users/${userId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: parsed.data.status }),
    });
  } catch (e) {
    return { error: getApiErrorMessage(e) };
  }

  revalidatePath('/admin');
  return { success: 'Estado del usuario actualizado.' };
}

export async function updateUserRoleAction(
  _prev: ManageState,
  formData: FormData,
): Promise<ManageState> {
  const userId = formData.get('userId');
  const parsed = updateUserRoleSchema.safeParse({ role: formData.get('role') });

  if (typeof userId !== 'string' || !userId || !parsed.success) {
    return { error: 'Datos inválidos.' };
  }

  try {
    await apiFetch(`/api/v1/users/${userId}`, {
      method: 'PATCH',
      body: JSON.stringify({ role: parsed.data.role }),
    });
  } catch (e) {
    return { error: getApiErrorMessage(e) };
  }

  revalidatePath('/admin');
  return { success: 'Rol asignado correctamente.' };
}

export async function resetUserPasswordAction(
  _prev: ManageState,
  formData: FormData,
): Promise<ManageState> {
  const userId = formData.get('userId');
  const parsed = resetUserPasswordSchema.safeParse({ newPassword: formData.get('newPassword') });

  if (typeof userId !== 'string' || !userId || !parsed.success) {
    return { error: parsed.success ? 'Usuario no especificado.' : parsed.error.issues[0]?.message };
  }

  try {
    await apiFetch(`/api/v1/users/${userId}/reset-password`, {
      method: 'POST',
      body: JSON.stringify({ newPassword: parsed.data.newPassword }),
    });
  } catch (e) {
    return { error: getApiErrorMessage(e) };
  }

  revalidatePath('/admin');
  return { success: 'Contraseña restablecida.' };
}

export async function deleteUserAction(
  _prev: ManageState,
  formData: FormData,
): Promise<ManageState> {
  const userId = formData.get('userId');

  if (typeof userId !== 'string' || !userId) {
    return { error: 'Usuario no especificado.' };
  }

  try {
    await apiFetch(`/api/v1/users/${userId}`, { method: 'DELETE' });
  } catch (e) {
    return { error: getApiErrorMessage(e) };
  }

  revalidatePath('/admin');
  return { success: 'Usuario eliminado.' };
}
