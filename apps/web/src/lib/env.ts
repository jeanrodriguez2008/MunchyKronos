/**
 * URL base del backend NestJS.
 * - API_INTERNAL_URL: para llamadas server-side (Server Components / Route Handlers).
 * - NEXT_PUBLIC_API_URL: fallback (también visible en cliente).
 * - Por defecto apunta a localhost:3001, que es el puerto interno de la API
 *   tanto en local como dentro del único servicio de Render (backend + frontend juntos).
 */
export const API_URL =
  process.env.API_INTERNAL_URL ??
  process.env.NEXT_PUBLIC_API_URL ??
  'http://localhost:3001';
