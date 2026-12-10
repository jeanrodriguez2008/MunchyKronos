'use server';

import { revalidatePath } from 'next/cache';
import { apiFetch, getApiErrorMessage } from '@/lib/api';
import { certifySchema } from '../_schemas/compensatory';

export interface CertifyState {
  error?: string;
  success?: string;
}

export async function certifyAction(
  _prev: CertifyState,
  formData: FormData,
): Promise<CertifyState> {
  const parsed = certifySchema.safeParse({
    employeeId: formData.get('employeeId'),
    workDate: formData.get('workDate'),
    dayType: formData.get('dayType'),
    shiftDuration: formData.get('shiftDuration'),
    hoursWorked: formData.get('hoursWorked'),
    justification: formData.get('justification'),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Datos inválidos.' };
  }

  try {
    await apiFetch('/api/v1/compensatory-days/records', {
      method: 'POST',
      body: JSON.stringify(parsed.data),
    });
  } catch (e) {
    return { error: getApiErrorMessage(e) };
  }

  revalidatePath('/compensatory');
  return { success: 'Trabajo certificado y saldo acreditado.' };
}
