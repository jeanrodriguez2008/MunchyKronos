import { z } from 'zod';

export const registerSchema = z
  .object({
    email: z.string().trim().email('Correo electrónico inválido.'),
    password: z
      .string()
      .min(8, 'La contraseña debe tener al menos 8 caracteres.')
      .regex(/[A-Z]/, 'Debe incluir al menos una mayúscula.')
      .regex(/[0-9]/, 'Debe incluir al menos un número.'),
    confirmPassword: z.string(),
    securityQuestion: z.string().min(5, 'Selecciona una pregunta de seguridad.'),
    securityAnswer: z.string().min(2, 'La respuesta de seguridad es obligatoria.').max(80),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Las contraseñas no coinciden.',
    path: ['confirmPassword'],
  });

export type RegisterInput = z.infer<typeof registerSchema>;
