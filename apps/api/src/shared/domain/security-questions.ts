export const SECURITY_QUESTIONS = [
  '¿Cuál es el nombre de tu primera mascota?',
  '¿Cuál es tu ciudad de nacimiento?',
  '¿Cuál es el nombre de soltera de tu madre?',
  '¿Cuál fue tu primera escuela?',
  '¿Cuál es tu comida favorita?',
] as const;

export type SecurityQuestion = (typeof SECURITY_QUESTIONS)[number];
