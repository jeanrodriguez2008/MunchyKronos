'use server';

import { apiFetch, getApiErrorMessage } from '@/lib/api';
import { registerSchema } from '../_schemas/register';

export interface RegisterState {
  error?: string;
  success?: string;
}

export async function registerAction(
  _prev: RegisterState,
  formData: FormData,
): Promise<RegisterState> {
  const parsed = registerSchema.safeParse({
    email: formData.get('email'),
    password: formData.get('password'),
    confirmPassword: formData.get('confirmPassword'),
    securityQuestion: formData.get('securityQuestion'),
    securityAnswer: formData.get('securityAnswer'),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Datos inválidos.' };
  }

  try {
    await apiFetch('/api/v1/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        email: parsed.data.email,
        password: parsed.data.password,
        securityQuestion: parsed.data.securityQuestion,
        securityAnswer: parsed.data.securityAnswer,
      }),
    });
  } catch (e) {
    return { error: getApiErrorMessage(e) };
  }

  return {
    success: 'Cuenta creada correctamente. Queda pendiente de aprobación por el webmaster.',
  };
}
