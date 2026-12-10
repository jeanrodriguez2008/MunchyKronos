import { z } from 'zod';

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Correo electrónico inválido.'),
  securityAnswer: z.string().min(2, 'La respuesta de seguridad es obligatoria.').max(80),
});

export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
