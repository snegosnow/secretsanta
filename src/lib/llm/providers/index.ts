import "server-only";

import type { LlmEnv } from "@/lib/server/env";

import type { ProviderId } from "../types";
import { createGeminiProvider } from "./gemini";
import { createGroqProvider } from "./groq";
import { createMockProvider } from "./mock";
import type { CompleteOptions, LlmProvider } from "./types";

export * from "./gemini";
export * from "./groq";
export * from "./http";
export * from "./types";

/** Заглушка на случай mock-режима без заданной задачи — реальные ответы задаёт llm/prompts.ts (этап 2). */
function defaultMockResponder(options: CompleteOptions): string {
  const lastUser = [...options.messages].reverse().find((m) => m.role === "user");
  return JSON.stringify({ ok: true, echo: lastUser?.content.slice(0, 80) ?? "" });
}

export function createProviders(
  env: LlmEnv,
  mockResponder = defaultMockResponder,
): Record<ProviderId, LlmProvider> {
  if (env.mock) {
    return {
      gemini: createMockProvider("gemini", env.geminiModel, mockResponder),
      groq: createMockProvider("groq", env.groqModel, mockResponder),
    };
  }
  return {
    gemini: createGeminiProvider({ apiKey: env.geminiApiKey, model: env.geminiModel }),
    groq: createGroqProvider({
      apiKey: env.groqApiKey,
      baseUrl: env.groqBaseUrl,
      model: env.groqModel,
    }),
  };
}
