import { z } from 'zod';

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Correo electrónico inválido.'),
});

export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
