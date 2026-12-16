import type { z } from "zod";

/**
 * Типизированный список записей в localStorage. Битые/несовместимые записи
 * молча отбрасываются при чтении (safeParse), а не валят всё приложение.
 */
export function createLocalList<T extends { id: string; createdAt: number }>(
  key: string,
  schema: z.ZodType<T>,
) {
  function readRaw(): unknown[] {
    if (typeof localStorage === "undefined") return [];
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    try {
      const parsed: unknown = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function writeAll(items: T[]): void {
    if (typeof localStorage === "undefined") return;
    localStorage.setItem(key, JSON.stringify(items));
  }

  return {
    list(): T[] {
      return readRaw()
        .map((item) => schema.safeParse(item))
        .filter((result): result is { success: true; data: T } => result.success)
        .map((result) => result.data)
        .sort((a, b) => b.createdAt - a.createdAt);
    },
    add(item: T): void {
      writeAll([item, ...this.list()]);
    },
    update(id: string, patch: Partial<T>): void {
      writeAll(this.list().map((item) => (item.id === id ? { ...item, ...patch } : item)));
    },
    remove(id: string): void {
      writeAll(this.list().filter((item) => item.id !== id));
    },
    clear(): void {
      writeAll([]);
    },
  };
}
