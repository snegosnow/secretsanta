// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";

import { createLocalList } from "@/lib/storage/local-list";
import { giftIdeaEntrySchema, type GiftIdeaEntry } from "@/lib/storage/schema";

function entry(partial: Partial<GiftIdeaEntry> = {}): GiftIdeaEntry {
  return {
    id: partial.id ?? `g${Math.random()}`,
    createdAt: partial.createdAt ?? Date.now(),
    budget: 100000,
    currency: "UZS",
    query: "коллега",
    clarifications: [],
    ideas: [{ title: "Термокружка", description: "Для кофе", estimatedPrice: 80000 }],
    ...partial,
  };
}

describe("createLocalList", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("сохраняет и читает записи, сортируя по дате (новые первыми)", () => {
    const list = createLocalList("test:gifts", giftIdeaEntrySchema);
    const a = entry({ id: "a", createdAt: 1 });
    const b = entry({ id: "b", createdAt: 2 });
    list.add(a);
    list.add(b);
    expect(list.list().map((x) => x.id)).toEqual(["b", "a"]);
  });

  it("отбрасывает повреждённые записи при чтении", () => {
    localStorage.setItem("test:broken", JSON.stringify([{ id: "x" }, entry({ id: "ok" })]));
    const list = createLocalList("test:broken", giftIdeaEntrySchema);
    expect(list.list().map((x) => x.id)).toEqual(["ok"]);
  });

  it("remove и clear работают", () => {
    const list = createLocalList("test:remove", giftIdeaEntrySchema);
    list.add(entry({ id: "a" }));
    list.add(entry({ id: "b" }));
    list.remove("a");
    expect(list.list().map((x) => x.id)).toEqual(["b"]);
    list.clear();
    expect(list.list()).toEqual([]);
  });

  it("update применяет частичные изменения", () => {
    const list = createLocalList("test:update", giftIdeaEntrySchema);
    list.add(entry({ id: "a", query: "старое" }));
    list.update("a", { query: "новое" });
    expect(list.list()[0].query).toBe("новое");
  });
});
