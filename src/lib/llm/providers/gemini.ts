import "server-only";

import { LlmError, isAbortError } from "../errors";
import { parseSse } from "../sse";
import type { ProviderId } from "../types";
import { providerFetch, withTimeout } from "./http";
import type { CompleteOptions, CompleteResult, LlmProvider, StreamOptions } from "./types";

const PROVIDER: ProviderId = "gemini";
const API_BASE = "https://generativelanguage.googleapis.com/v1beta";

interface GeminiConfig {
  apiKey?: string;
  model: string;
}

function toGeminiRequest(options: CompleteOptions) {
  const systemParts = options.messages.filter((m) => m.role === "system").map((m) => m.content);
  const contents = options.messages
    .filter((m) => m.role !== "system")
    .map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    }));
  return {
    ...(systemParts.length > 0
      ? { systemInstruction: { parts: [{ text: systemParts.join("\n\n") }] } }
      : {}),
    contents,
    generationConfig: {
      temperature: options.temperature ?? 0.6,
      maxOutputTokens: options.maxOutputTokens ?? 8192,
      ...(options.json ? { responseMimeType: "application/json" } : {}),
    },
  };
}

function extractText(candidate: unknown): string {
  const parts = (candidate as { content?: { parts?: { text?: string }[] } })?.content?.parts;
  if (!Array.isArray(parts)) return "";
  return parts.map((p) => p.text ?? "").join("");
}

export function createGeminiProvider(config: GeminiConfig): LlmProvider {
  const { apiKey, model } = config;

  async function* streamGenerator(options: StreamOptions): AsyncGenerator<string, void, void> {
    if (!apiKey) throw new LlmError("no_key", { provider: PROVIDER });
    const signal = withTimeout(options.signal, options.firstChunkTimeoutMs ?? 60_000);
    const url = `${API_BASE}/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse&key=${apiKey}`;
    let response: Response;
    try {
      response = await providerFetch(PROVIDER, url, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(toGeminiRequest(options)),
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
        const candidate = (parsed as { candidates?: unknown[] })?.candidates?.[0];
        const text = extractText(candidate);
        if (text) {
          any = true;
          yield text;
        }
        const finishReason = (candidate as { finishReason?: string })?.finishReason;
        if (
          finishReason &&
          finishReason !== "STOP" &&
          finishReason !== "FINISH_REASON_UNSPECIFIED"
        ) {
          throw new LlmError("invalid_output", {
            provider: PROVIDER,
            partial: any,
            detail: `finishReason=${finishReason}`,
          });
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
      let text = "";
      for await (const chunk of streamGenerator(options)) text += chunk;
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

export interface GeminiModelInfo {
  name: string;
  displayName?: string;
  supportsGenerateContent: boolean;
}

/** Список моделей, доступных ключу, — для проверки GEMINI_MODEL на этапе настройки. */
export async function listGeminiModels(
  apiKey: string,
  signal?: AbortSignal,
): Promise<GeminiModelInfo[]> {
  const response = await providerFetch(PROVIDER, `${API_BASE}/models?key=${apiKey}&pageSize=200`, {
    signal,
  });
  const data = (await response.json()) as {
    models?: { name: string; displayName?: string; supportedGenerationMethods?: string[] }[];
  };
  return (data.models ?? []).map((m) => ({
    name: m.name.replace(/^models\//, ""),
    displayName: m.displayName,
    supportsGenerateContent: (m.supportedGenerationMethods ?? []).includes("generateContent"),
  }));
}
