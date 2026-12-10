'use server';

import { apiFetch, getApiErrorMessage } from '@/lib/api';
import { resetPasswordSchema } from '../_schemas/reset-password';

export interface ResetState {
  error?: string;
  success?: string;
}

export async function resetPasswordAction(
  _prev: ResetState,
  formData: FormData,
): Promise<ResetState> {
  const parsed = resetPasswordSchema.safeParse({
    token: formData.get('token'),
    newPassword: formData.get('newPassword'),
    confirmPassword: formData.get('confirmPassword'),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Datos inválidos.' };
  }

  try {
    await apiFetch('/api/v1/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({
        token: parsed.data.token,
        newPassword: parsed.data.newPassword,
      }),
    });
  } catch (e) {
    return { error: getApiErrorMessage(e) };
  }

  return { success: 'Contraseña restablecida correctamente. Ya puedes iniciar sesión.' };
}
