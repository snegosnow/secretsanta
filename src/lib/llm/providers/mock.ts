import "server-only";

import type { ProviderId } from "../types";
import type { CompleteOptions, CompleteResult, LlmProvider, StreamOptions } from "./types";

/**
 * Детерминированный провайдер для разработки и E2E-тестов (LLM_MOCK=1).
 * Не обращается к сети. Возвращает валидный для текущей задачи JSON,
 * определяя её по ключевым словам в system-сообщении (см. prompts.ts).
 */
export function createMockProvider(
  id: ProviderId,
  model: string,
  responder: (options: CompleteOptions) => string,
): LlmProvider {
  async function* streamGenerator(options: StreamOptions): AsyncGenerator<string, void, void> {
    const text = responder(options);
    const chunkSize = 24;
    for (let i = 0; i < text.length; i += chunkSize) {
      if (options.signal?.aborted) return;
      await new Promise((resolve) => setTimeout(resolve, 1));
      yield text.slice(i, i + chunkSize);
    }
  }

  return {
    id,
    model,
    configured: true,
    async complete(options: CompleteOptions): Promise<CompleteResult> {
      return { text: responder(options), provider: id, model };
    },
    stream: streamGenerator,
    async ping() {
      return { latencyMs: 1, reply: "ok" };
    },
  };
}
