'use server';

import { revalidatePath } from 'next/cache';
import { apiFetch, getApiErrorMessage } from '@/lib/api';
import { submitLeaveSchema } from '../_schemas/absences';

export interface SubmitState {
  error?: string;
  success?: string;
}

export async function submitLeaveAction(
  _prev: SubmitState,
  formData: FormData,
): Promise<SubmitState> {
  const parsed = submitLeaveSchema.safeParse({
    employeeId: formData.get('employeeId') || undefined,
    classification: formData.get('classification'),
    startDate: formData.get('startDate'),
    endDate: formData.get('endDate'),
    durationType: formData.get('durationType'),
    startTime: formData.get('startTime') || undefined,
    endTime: formData.get('endTime') || undefined,
    reasonCategory: formData.get('reasonCategory'),
    reasonDetail: formData.get('reasonDetail'),
    overrideReason: formData.get('overrideReason') || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Datos inválidos.' };
  }

  const payload = {
    ...(parsed.data.employeeId ? { employeeId: parsed.data.employeeId } : {}),
    classification: parsed.data.classification,
    startDate: parsed.data.startDate,
    endDate: parsed.data.endDate,
    durationType: parsed.data.durationType,
    startTime: parsed.data.startTime || null,
    endTime: parsed.data.endTime || null,
    reasonCategory: parsed.data.reasonCategory,
    reasonDetail: parsed.data.reasonDetail,
    overrideReason: parsed.data.overrideReason || null,
  };

  try {
    await apiFetch('/api/v1/leaves-absences/requests', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  } catch (e) {
    return { error: getApiErrorMessage(e) };
  }

  revalidatePath('/absences');
  return { success: 'Solicitud enviada correctamente.' };
}
