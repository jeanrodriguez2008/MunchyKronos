'use server';

import { revalidatePath } from 'next/cache';
import { apiFetch, getApiErrorMessage } from '@/lib/api';

export interface CancelState {
  error?: string;
  success?: string;
}

export async function cancelLeaveAction(
  _prev: CancelState,
  formData: FormData,
): Promise<CancelState> {
  const leaveId = formData.get('leaveId');
  if (typeof leaveId !== 'string' || !leaveId) {
    return { error: 'Solicitud no especificada.' };
  }

  try {
    await apiFetch(`/api/v1/leaves-absences/${leaveId}/cancel`, { method: 'PATCH' });
  } catch (e) {
    return { error: getApiErrorMessage(e) };
  }

  revalidatePath('/absences');
  return { success: 'Solicitud cancelada.' };
}
