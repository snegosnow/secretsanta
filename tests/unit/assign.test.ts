import { describe, expect, it } from "vitest";

import { assign } from "@/lib/draw/assign";
import type { DrawParticipant } from "@/lib/storage/schema";

function participants(n: number): DrawParticipant[] {
  return Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `Участник ${i}` }));
}

describe("assign", () => {
  it("бросает ошибку при менее чем 3 участниках", () => {
    expect(() => assign(participants(2))).toThrow();
  });

  it("для 3–30 участников никто не дарит себе и каждый получает ровно один подарок", () => {
    for (let n = 3; n <= 30; n += 1) {
      const list = participants(n);
      const assignments = assign(list);
      expect(assignments).toHaveLength(n);

      for (const a of assignments) {
        expect(a.giverId).not.toBe(a.receiverId);
      }

      const givers = new Set(assignments.map((a) => a.giverId));
      const receivers = new Set(assignments.map((a) => a.receiverId));
      expect(givers.size).toBe(n);
      expect(receivers.size).toBe(n);
      for (const p of list) {
        expect(givers.has(p.id)).toBe(true);
        expect(receivers.has(p.id)).toBe(true);
      }
    }
  });

  it("результат рандомизирован между вызовами (не всегда одинаковый порядок)", () => {
    const list = participants(6);
    const results = new Set(Array.from({ length: 20 }, () => JSON.stringify(assign(list))));
    expect(results.size).toBeGreaterThan(1);
  });
});
