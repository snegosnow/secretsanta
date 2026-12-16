import { afterEach, describe, expect, it, vi } from "vitest";

import { searchGiftImage } from "@/lib/images/unsplash";

const ORIGINAL_ENV = process.env.UNSPLASH_ACCESS_KEY;

afterEach(() => {
  process.env.UNSPLASH_ACCESS_KEY = ORIGINAL_ENV;
  vi.unstubAllGlobals();
});

describe("searchGiftImage", () => {
  it("returns null without an access key", async () => {
    delete process.env.UNSPLASH_ACCESS_KEY;
    await expect(searchGiftImage("термокружка")).resolves.toBeNull();
  });

  it("returns null for an empty query", async () => {
    process.env.UNSPLASH_ACCESS_KEY = "test-key";
    await expect(searchGiftImage("  ")).resolves.toBeNull();
  });

  it("returns a mapped photo on a successful response", async () => {
    process.env.UNSPLASH_ACCESS_KEY = "test-key";
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          results: [
            {
              urls: { regular: "https://images.unsplash.com/photo-1" },
              alt_description: "a mug",
              user: { name: "Jane Doe", links: { html: "https://unsplash.com/@jane" } },
            },
          ],
        }),
      }),
    );
    const result = await searchGiftImage("термокружка");
    expect(result).toEqual({
      url: "https://images.unsplash.com/photo-1",
      alt: "a mug",
      photographerName: "Jane Doe",
      photographerUrl: "https://unsplash.com/@jane?utm_source=secret-santa&utm_medium=referral",
    });
  });

  it("returns null when the API responds with an error", async () => {
    process.env.UNSPLASH_ACCESS_KEY = "test-key";
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, json: async () => ({}) }));
    await expect(searchGiftImage("термокружка")).resolves.toBeNull();
  });

  it("returns null when there are no results", async () => {
    process.env.UNSPLASH_ACCESS_KEY = "test-key";
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: true, json: async () => ({ results: [] }) }),
    );
    await expect(searchGiftImage("термокружка")).resolves.toBeNull();
  });

  it("returns null when fetch throws", async () => {
    process.env.UNSPLASH_ACCESS_KEY = "test-key";
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("network")));
    await expect(searchGiftImage("термокружка")).resolves.toBeNull();
  });
});
