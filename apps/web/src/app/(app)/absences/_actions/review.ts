'use server';

import { revalidatePath } from 'next/cache';
import { apiFetch, getApiErrorMessage } from '@/lib/api';
import { reviewSchema } from '../_schemas/absences';

export interface ReviewState {
  error?: string;
  success?: string;
}

export async function reviewLeaveAction(
  _prev: ReviewState,
  formData: FormData,
): Promise<ReviewState> {
  const leaveId = formData.get('leaveId');
  const parsed = reviewSchema.safeParse({
    decision: formData.get('decision'),
    reviewComment: formData.get('reviewComment') || undefined,
  });

  if (typeof leaveId !== 'string' || !leaveId || !parsed.success) {
    return { error: 'Datos inválidos.' };
  }

  try {
    await apiFetch(`/api/v1/leaves-absences/${leaveId}/review`, {
      method: 'PATCH',
      body: JSON.stringify({
        decision: parsed.data.decision,
        reviewComment: parsed.data.reviewComment || undefined,
      }),
    });
  } catch (e) {
    return { error: getApiErrorMessage(e) };
  }

  revalidatePath('/absences');
  return {
    success:
      parsed.data.decision === 'APPROVED' ? 'Solicitud aprobada.' : 'Solicitud rechazada.',
  };
}
