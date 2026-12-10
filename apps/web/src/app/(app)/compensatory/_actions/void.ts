'use server';

import { revalidatePath } from 'next/cache';
import { apiFetch, getApiErrorMessage } from '@/lib/api';
import { voidSchema } from '../_schemas/compensatory';

export interface VoidState {
  error?: string;
  success?: string;
}

export async function voidAction(
  _prev: VoidState,
  formData: FormData,
): Promise<VoidState> {
  const recordId = formData.get('recordId');
  const parsed = voidSchema.safeParse({ reason: formData.get('reason') });

  if (typeof recordId !== 'string' || !recordId || !parsed.success) {
    return { error: 'Debe indicar un motivo válido.' };
  }

  try {
    await apiFetch(`/api/v1/compensatory-days/records/${recordId}/void`, {
      method: 'POST',
      body: JSON.stringify({ reason: parsed.data.reason }),
    });
  } catch (e) {
    return { error: getApiErrorMessage(e) };
  }

  revalidatePath('/compensatory');
  return { success: 'Registro anulado.' };
}
