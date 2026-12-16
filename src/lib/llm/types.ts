/** Общие типы LLM-слоя, безопасные для клиентского бандла (без ключей). */

export const PROVIDER_IDS = ["gemini", "groq"] as const;
export type ProviderId = (typeof PROVIDER_IDS)[number];

export const MODEL_MODES = ["auto", "gemini", "groq"] as const;
export type ModelMode = (typeof MODEL_MODES)[number];

/** Тип задачи определяет порядок провайдеров в режиме «Авто». */
export type LlmTask = "generate" | "outline" | "style" | "edit" | "ping";

export const PROVIDER_LABELS: Record<ProviderId, string> = {
  gemini: "Gemini",
  groq: "Groq",
};

export const MODE_LABELS: Record<ModelMode, string> = {
  auto: "Авто",
  gemini: "Gemini",
  groq: "Groq",
};

export type LlmErrorKind =
  | "no_key"
  | "auth"
  | "rate_limit"
  | "server"
  | "timeout"
  | "network"
  | "bad_request"
  | "model_not_found"
  | "invalid_output"
  | "aborted";

export interface FallbackNotice {
  from: ProviderId;
  to: ProviderId;
  reason: LlmErrorKind;
  message: string;
}

export type ProviderHealth = "ok" | "unconfigured" | "error" | "unknown";

export interface ProviderStatus {
  id: ProviderId;
  label: string;
  model: string;
  configured: boolean;
  health: ProviderHealth;
  latencyMs?: number;
  error?: string;
  /** Для Gemini: модели, доступные ключу (если модель из .env не найдена). */
  suggestions?: string[];
  /** Провайдер временно исключён после лимита/сбоев (до этого времени, ms). */
  cooldownUntil?: number;
}

export interface ModelsResponse {
  mock: boolean;
  checked: boolean;
  providers: ProviderStatus[];
}

export interface PingResponse {
  ok: boolean;
  provider?: ProviderId;
  model?: string;
  latencyMs?: number;
  reply?: string;
  fallbacks: FallbackNotice[];
  error?: { kind: LlmErrorKind; message: string };
}

export const ERROR_MESSAGES: Record<LlmErrorKind, string> = {
  no_key: "API-ключ не задан в .env.local",
  auth: "Ключ отклонён провайдером",
  rate_limit: "Превышен лимит запросов",
  server: "Сбой на стороне провайдера",
  timeout: "Провайдер не ответил вовремя",
  network: "Нет соединения с провайдером",
  bad_request: "Провайдер отклонил запрос",
  model_not_found: "Модель не найдена",
  invalid_output: "Модель вернула некорректный ответ",
  aborted: "Запрос отменён",
};
