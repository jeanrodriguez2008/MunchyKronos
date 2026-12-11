import { cache } from 'react';
import { cookies } from 'next/headers';
import { apiFetch } from './api';
import { cachedCatalog } from './catalog-cache';
import { COOKIE_ACCESS } from './cookies';

export type UserRole = 'ADMIN' | 'AREA_MANAGER' | 'EMPLOYEE';

export interface SessionUser {
  id: string;
  email: string;
  role: UserRole;
  effectivePermissions: string[];
  employee: {
    id: string;
    employeeCode: string;
    firstName: string;
    lastName: string;
    departmentId: string;
  } | null;
  managedDepartmentIds: string[];
}

/**
 * Obtiene la sesión actual desde el backend (/auth/me).
 * Devuelve null si no hay token o el token ya no es válido.
 *
 * `cache` evita repetir la llamada cuando layout y página la piden en el
 * mismo render; además se memoiza ~30 s por token para no volver a consultar
 * la base de datos en cada navegación entre pantallas.
 */
export const getSession = cache(async (): Promise<SessionUser | null> => {
  const cookieStore = await cookies();
  const access = cookieStore.get(COOKIE_ACCESS)?.value;
  if (!access) return null;

  return cachedCatalog(
    `session:${access}`,
    async () => {
      try {
        return await apiFetch<SessionUser>('/api/v1/auth/me');
      } catch {
        return null;
      }
    },
    30_000,
  );
});


