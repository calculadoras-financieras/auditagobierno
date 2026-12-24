// Memoria breve dentro de cada servidor: evita repetir en cada visita las consultas grandes (listado de promesas,
// minigráficas). Complementa a la caché de páginas (lib/page-cache.ts), que en *.workers.dev no existe.
// Solo guarda resultados YA calculados y públicos; nunca nada del panel ni de una persona concreta.
const store = new Map<string, { at: number; value: unknown }>();

export async function memo<T>(key: string, ttlMs: number, load: () => Promise<T>, now = Date.now()): Promise<T> {
  const hit = store.get(key);
  if (hit && now - hit.at < ttlMs) return hit.value as T;
  const value = await load();
  store.set(key, { at: now, value });
  return value;
}
export const clearMemo = () => store.clear();
