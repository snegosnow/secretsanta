import { ERROR_MESSAGES, type LlmErrorKind, type ProviderId } from "./types";

export class LlmError extends Error {
  readonly kind: LlmErrorKind;
  readonly provider?: ProviderId;
  readonly status?: number;
  /** Через сколько мс можно повторить (для rate_limit). */
  readonly retryAfterMs?: number;
  /** Ошибка случилась после того, как часть ответа уже была получена. */
  readonly partial: boolean;

  constructor(
    kind: LlmErrorKind,
    options: {
      provider?: ProviderId;
      status?: number;
      retryAfterMs?: number;
      partial?: boolean;
      detail?: string;
      cause?: unknown;
    } = {},
  ) {
    const base = ERROR_MESSAGES[kind];
    super(options.detail ? `${base}: ${options.detail}` : base, { cause: options.cause });
    this.name = "LlmError";
    this.kind = kind;
    this.provider = options.provider;
    this.status = options.status;
    this.retryAfterMs = options.retryAfterMs;
    this.partial = options.partial ?? false;
  }

  withPartial(partial: boolean): LlmError {
    return new LlmError(this.kind, {
      provider: this.provider,
      status: this.status,
      retryAfterMs: this.retryAfterMs,
      partial,
      detail: this.message,
      cause: this.cause,
    });
  }
}

export function isAbortError(error: unknown): boolean {
  return (
    (error instanceof DOMException &&
      (error.name === "AbortError" || error.name === "TimeoutError")) ||
    (error instanceof Error && error.name === "AbortError")
  );
}

/** Приводит HTTP-статус ответа провайдера к виду ошибки. */
export function kindFromStatus(status: number, body = ""): LlmErrorKind {
  if (status === 429) return "rate_limit";
  if (status === 401 || status === 403) return "auth";
  if (status === 404) return "model_not_found";
  if (status === 408 || status === 504) return "timeout";
  if (status >= 500) return "server";
  if (status === 400 && /api[ _-]?key/i.test(body)) return "auth";
  return "bad_request";
}

/** Retry-After: секунды или HTTP-дата. */
export function parseRetryAfter(header: string | null): number | undefined {
  if (!header) return undefined;
  const seconds = Number(header);
  if (Number.isFinite(seconds)) return Math.max(0, seconds * 1000);
  const date = Date.parse(header);
  return Number.isNaN(date) ? undefined : Math.max(0, date - Date.now());
}

/** Сокращает тело ошибки провайдера до читаемого фрагмента. */
export function extractErrorDetail(body: string): string {
  try {
    const json = JSON.parse(body) as { error?: { message?: string } | string };
    const message = typeof json.error === "string" ? json.error : json.error?.message;
    if (message) return message.slice(0, 300);
  } catch {
    // тело не JSON — вернём как есть
  }
  return body.slice(0, 300);
}
