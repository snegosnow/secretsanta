import "server-only";

import { LlmError, isAbortError } from "../errors";
import { parseSse } from "../sse";
import type { ProviderId } from "../types";
import { providerFetch, withTimeout } from "./http";
import type { CompleteOptions, CompleteResult, LlmProvider, StreamOptions } from "./types";

const PROVIDER: ProviderId = "groq";

interface GroqConfig {
  apiKey?: string;
  baseUrl: string;
  model: string;
}

function toGroqBody(options: CompleteOptions, model: string, stream: boolean) {
  return {
    model,
    messages: options.messages,
    temperature: options.temperature ?? 0.4,
    max_completion_tokens: options.maxOutputTokens ?? 8192,
    stream,
    ...(options.json ? { response_format: { type: "json_object" } } : {}),
  };
}

export function createGroqProvider(config: GroqConfig): LlmProvider {
  const { apiKey, baseUrl, model } = config;

  async function* streamGenerator(options: StreamOptions): AsyncGenerator<string, void, void> {
    if (!apiKey) throw new LlmError("no_key", { provider: PROVIDER });
    const signal = withTimeout(options.signal, options.firstChunkTimeoutMs ?? 60_000);
    let response: Response;
    try {
      response = await providerFetch(PROVIDER, `${baseUrl}/chat/completions`, {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${apiKey}` },
        body: JSON.stringify(toGroqBody(options, model, true)),
        signal: options.signal,
      });
    } catch (error) {
      if (isAbortError(error)) throw new LlmError("timeout", { provider: PROVIDER });
      throw error;
    }
    if (!response.body)
      throw new LlmError("server", { provider: PROVIDER, detail: "Пустой поток" });
    let any = false;
    try {
      for await (const msg of parseSse(response.body)) {
        if (!msg.data || msg.data === "[DONE]") continue;
        let parsed: unknown;
        try {
          parsed = JSON.parse(msg.data);
        } catch {
          continue;
        }
        const delta = (parsed as { choices?: { delta?: { content?: string } }[] })?.choices?.[0]
          ?.delta;
        if (delta?.content) {
          any = true;
          yield delta.content;
        }
      }
    } catch (error) {
      if (error instanceof LlmError) throw error.withPartial(any);
      if (isAbortError(error) || signal.aborted)
        throw new LlmError("timeout", { provider: PROVIDER, partial: any });
      throw new LlmError("network", { provider: PROVIDER, partial: any, cause: error });
    }
  }

  return {
    id: PROVIDER,
    model,
    configured: Boolean(apiKey),

    async complete(options: CompleteOptions): Promise<CompleteResult> {
      if (!apiKey) throw new LlmError("no_key", { provider: PROVIDER });
      const response = await providerFetch(PROVIDER, `${baseUrl}/chat/completions`, {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${apiKey}` },
        body: JSON.stringify(toGroqBody(options, model, false)),
        signal: options.signal,
      });
      const data = (await response.json()) as { choices?: { message?: { content?: string } }[] };
      const text = data.choices?.[0]?.message?.content ?? "";
      if (!text)
        throw new LlmError("invalid_output", { provider: PROVIDER, detail: "Пустой ответ" });
      return { text, provider: PROVIDER, model };
    },

    stream: streamGenerator,

    async ping(signal) {
      const start = Date.now();
      const result = await this.complete({
        messages: [{ role: "user", content: 'Ответь одним словом: "ok".' }],
        maxOutputTokens: 16,
        signal,
      });
      return { latencyMs: Date.now() - start, reply: result.text.trim() };
    },
  };
}
