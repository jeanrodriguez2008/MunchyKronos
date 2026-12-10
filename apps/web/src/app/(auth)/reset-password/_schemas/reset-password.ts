import { z } from 'zod';

export const resetPasswordSchema = z
  .object({
    token: z.string().min(10, 'Token inválido.'),
    newPassword: z
      .string()
      .min(8, 'La contraseña debe tener al menos 8 caracteres.')
      .regex(/[A-Z]/, 'Debe incluir al menos una mayúscula.')
      .regex(/[0-9]/, 'Debe incluir al menos un número.'),
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: 'Las contraseñas no coinciden.',
    path: ['confirmPassword'],
  });

export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
