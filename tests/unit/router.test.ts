import { afterEach, describe, expect, it, vi } from "vitest";

import { LlmError } from "@/lib/llm/errors";
import type { LlmProvider } from "@/lib/llm/providers/types";
import { clearCooldowns, planAttempts, withFallback } from "@/lib/llm/router";
import type { ProviderId } from "@/lib/llm/types";

function fakeProvider(id: ProviderId, configured = true): LlmProvider {
  return {
    id,
    model: `${id}-model`,
    configured,
    complete: vi.fn(),
    stream: vi.fn() as unknown as LlmProvider["stream"],
    ping: vi.fn(),
  };
}

afterEach(() => {
  clearCooldowns();
  vi.restoreAllMocks();
});

describe("planAttempts", () => {
  it("ставит gemini первым для generate в режиме auto", () => {
    const providers = { gemini: fakeProvider("gemini"), groq: fakeProvider("groq") };
    const plan = planAttempts({ providers, task: "generate", mode: "auto" });
    expect(plan.map((a) => a.id)).toEqual(["gemini", "groq"]);
  });

  it("ставит groq первым для edit в режиме auto", () => {
    const providers = { gemini: fakeProvider("gemini"), groq: fakeProvider("groq") };
    const plan = planAttempts({ providers, task: "edit", mode: "auto" });
    expect(plan.map((a) => a.id)).toEqual(["groq", "gemini"]);
  });

  it("пропускает невалидного провайдера, оставляя настроенный первым", () => {
    const providers = { gemini: fakeProvider("gemini", false), groq: fakeProvider("groq") };
    const plan = planAttempts({ providers, task: "generate", mode: "auto" });
    expect(plan.map((a) => a.id)).toEqual(["groq"]);
  });
});

describe("withFallback", () => {
  it("переключается на второго провайдера при 429 и запоминает cooldown", async () => {
    const providers = { gemini: fakeProvider("gemini"), groq: fakeProvider("groq") };
    let calls = 0;
    const { result, provider, fallbacks } = await withFallback(
      { providers, task: "generate", mode: "auto" },
      async (attempt) => {
        calls += 1;
        if (attempt.id === "gemini")
          throw new LlmError("rate_limit", { provider: "gemini", retryAfterMs: 5000 });
        return "ok";
      },
    );
    expect(result).toBe("ok");
    expect(provider).toBe("groq");
    expect(calls).toBe(2);
    expect(fallbacks).toHaveLength(1);
    expect(fallbacks[0]).toMatchObject({ from: "gemini", to: "groq", reason: "rate_limit" });
  });

  it("не переключается при bad_request — пробрасывает ошибку сразу", async () => {
    const providers = { gemini: fakeProvider("gemini"), groq: fakeProvider("groq") };
    let calls = 0;
    await expect(
      withFallback({ providers, task: "generate", mode: "auto" }, async () => {
        calls += 1;
        throw new LlmError("bad_request", { provider: "gemini" });
      }),
    ).rejects.toThrow();
    expect(calls).toBe(1);
  });

  it("бросает исходную ошибку, если все провайдеры недоступны", async () => {
    const providers = { gemini: fakeProvider("gemini"), groq: fakeProvider("groq") };
    await expect(
      withFallback({ providers, task: "generate", mode: "auto" }, async (attempt) => {
        throw new LlmError("server", { provider: attempt.id });
      }),
    ).rejects.toThrow();
  });
});
