/** Короткий уникальный идентификатор (работает и в браузере, и в Node). */
export function createId(prefix = ""): string {
  const raw = globalThis.crypto.randomUUID().replace(/-/g, "").slice(0, 16);
  return prefix ? `${prefix}_${raw}` : raw;
}
