import type { ProviderId } from "../types";

export interface LlmMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface CompleteOptions {
  messages: LlmMessage[];
  json?: boolean;
  temperature?: number;
  maxOutputTokens?: number;
  signal?: AbortSignal;
}

export interface CompleteResult {
  text: string;
  provider: ProviderId;
  model: string;
}

export interface StreamOptions extends CompleteOptions {
  /** Мс ожидания первого чанка, иначе таймаут. */
  firstChunkTimeoutMs?: number;
}

/** Общий интерфейс провайдера LLM. Реализации не должны выбрасывать "сырые" fetch-ошибки — только LlmError. */
export interface LlmProvider {
  readonly id: ProviderId;
  readonly model: string;
  readonly configured: boolean;
  complete(options: CompleteOptions): Promise<CompleteResult>;
  stream(options: StreamOptions): AsyncGenerator<string, void, void>;
  /** Лёгкий запрос для проверки доступности ключа и модели. */
  ping(signal?: AbortSignal): Promise<{ latencyMs: number; reply: string }>;
}
