'use server';

import { apiFetch, getApiErrorMessage } from '@/lib/api';
import { forgotPasswordSchema } from '../_schemas/forgot-password';

export interface ForgotState {
  error?: string;
  message?: string;
  resetToken?: string;
}

export async function forgotPasswordAction(
  _prev: ForgotState,
  formData: FormData,
): Promise<ForgotState> {
  const parsed = forgotPasswordSchema.safeParse({ email: formData.get('email') });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Datos inválidos.' };
  }

  try {
    const data = await apiFetch<{ message: string; resetToken?: string }>(
      '/api/v1/auth/forgot-password',
      {
        method: 'POST',
        body: JSON.stringify({ email: parsed.data.email }),
      },
    );
    return { message: data.message, resetToken: data.resetToken };
  } catch (e) {
    return { error: getApiErrorMessage(e) };
  }
}
