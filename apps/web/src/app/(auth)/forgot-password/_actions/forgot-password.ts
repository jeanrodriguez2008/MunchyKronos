'use server';

import { apiFetch, getApiErrorMessage } from '@/lib/api';

export interface QuestionState {
  error?: string;
  email?: string;
  securityQuestion?: string | null;
}

export interface ForgotState {
  error?: string;
  message?: string;
  resetToken?: string;
}

export async function getSecurityQuestionAction(
  _prev: QuestionState,
  formData: FormData,
): Promise<QuestionState> {
  const email = String(formData.get('email') ?? '').trim();
  if (!email) {
    return { error: 'Ingresa tu correo electrónico.' };
  }

  try {
    const data = await apiFetch<{ securityQuestion: string | null }>(
      '/api/v1/auth/security-question',
      {
        method: 'POST',
        body: JSON.stringify({ email }),
      },
    );
    return { email, securityQuestion: data.securityQuestion };
  } catch (e) {
    return { error: getApiErrorMessage(e) };
  }
}

export async function forgotPasswordAction(
  _prev: ForgotState,
  formData: FormData,
): Promise<ForgotState> {
  const email = String(formData.get('email') ?? '').trim();
  const securityAnswer = String(formData.get('securityAnswer') ?? '');

  try {
    const data = await apiFetch<{ message: string; resetToken?: string }>(
      '/api/v1/auth/forgot-password',
      {
        method: 'POST',
        body: JSON.stringify({ email, securityAnswer }),
      },
    );
    return { message: data.message, resetToken: data.resetToken };
  } catch (e) {
    return { error: getApiErrorMessage(e) };
  }
}
