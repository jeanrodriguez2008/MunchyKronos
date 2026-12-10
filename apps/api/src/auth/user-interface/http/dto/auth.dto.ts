import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().email('Correo electrónico inválido.'),
  password: z.string().min(6, 'La contraseña debe tener al menos 6 caracteres.'),
});

export type LoginDto = z.infer<typeof loginSchema>;

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(10, 'Refresh token requerido.'),
});

export type RefreshTokenDto = z.infer<typeof refreshTokenSchema>;

export const registerSchema = z.object({
  email: z.string().trim().email('Correo electrónico inválido.'),
  password: z
    .string()
    .min(8, 'La contraseña debe tener al menos 8 caracteres.')
    .regex(/[A-Z]/, 'Debe incluir al menos una mayúscula.')
    .regex(/[0-9]/, 'Debe incluir al menos un número.'),
  securityQuestion: z.string().min(5, 'Selecciona una pregunta de seguridad.'),
  securityAnswer: z.string().min(2, 'La respuesta de seguridad es obligatoria.').max(80),
});

export type RegisterDto = z.infer<typeof registerSchema>;

export const securityQuestionSchema = z.object({
  email: z.string().trim().email('Correo electrónico inválido.'),
});

export type SecurityQuestionDto = z.infer<typeof securityQuestionSchema>;

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Correo electrónico inválido.'),
  securityAnswer: z.string().min(2, 'La respuesta de seguridad es obligatoria.'),
});

export type ForgotPasswordDto = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z.object({
  token: z.string().min(10, 'Token inválido.'),
  newPassword: z
    .string()
    .min(8, 'La contraseña debe tener al menos 8 caracteres.')
    .regex(/[A-Z]/, 'Debe incluir al menos una mayúscula.')
    .regex(/[0-9]/, 'Debe incluir al menos un número.'),
});

export type ResetPasswordDto = z.infer<typeof resetPasswordSchema>;
