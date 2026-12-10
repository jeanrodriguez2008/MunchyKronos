/**
 * URL base del backend NestJS.
 * - API_INTERNAL_URL: para llamadas server-side (Server Components / Route Handlers).
 * - NEXT_PUBLIC_API_URL: fallback (también visible en cliente).
 * - Por defecto apunta al despliegue de producción en Render.
 */
export const API_URL =
  process.env.API_INTERNAL_URL ??
  process.env.NEXT_PUBLIC_API_URL ??
  'https://munchykronos-api.onrender.com';
