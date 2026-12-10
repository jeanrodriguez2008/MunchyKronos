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
