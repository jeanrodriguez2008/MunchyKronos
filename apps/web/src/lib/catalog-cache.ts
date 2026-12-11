/**
 * Caché en memoria (por proceso) para catálogos que cambian poco:
 * sedes, departamentos y cargos. Evita una llamada a la API + consulta a
 * la base de datos en cada navegación.
 *
 * Se invalida explícitamente desde las acciones de administración cuando
 * se crea/edita/elimina un catálogo.
 */

interface CacheEntry {
  value: unknown;
  expires: number;
}

const store = new Map<string, CacheEntry>();
const DEFAULT_TTL_MS = 120_000;

export async function cachedCatalog<T>(
  key: string,
  loader: () => Promise<T>,
  ttlMs: number = DEFAULT_TTL_MS,
): Promise<T> {
  const now = Date.now();
  const hit = store.get(key);
  if (hit && hit.expires > now) {
    return hit.value as T;
  }

  const value = await loader();
  store.set(key, { value, expires: now + ttlMs });
  return value;
}

export function invalidateCatalogCache(prefix?: string): void {
  if (!prefix) {
    store.clear();
    return;
  }
  for (const key of [...store.keys()]) {
    if (key.startsWith(prefix)) store.delete(key);
  }
}
