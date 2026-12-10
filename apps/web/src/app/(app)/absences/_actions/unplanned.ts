'use server';

import { revalidatePath } from 'next/cache';
import { apiFetch, getApiErrorMessage } from '@/lib/api';
import { unplannedSchema } from '../_schemas/absences';

export interface UnplannedState {
  error?: string;
  success?: string;
}

export async function unplannedAction(
  _prev: UnplannedState,
  formData: FormData,
): Promise<UnplannedState> {
  const parsed = unplannedSchema.safeParse({
    employeeId: formData.get('employeeId'),
    classification: formData.get('classification'),
    startDate: formData.get('startDate'),
    endDate: formData.get('endDate'),
    durationType: formData.get('durationType'),
    reasonCategory: formData.get('reasonCategory'),
    reasonDetail: formData.get('reasonDetail'),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Datos inválidos.' };
  }

  try {
    await apiFetch('/api/v1/leaves-absences/unplanned', {
      method: 'POST',
      body: JSON.stringify(parsed.data),
    });
  } catch (e) {
    return { error: getApiErrorMessage(e) };
  }

  revalidatePath('/absences');
  return { success: 'Ausencia no planificada registrada.' };
}
