import "server-only";

import {
  extractErrorDetail,
  isAbortError,
  kindFromStatus,
  LlmError,
  parseRetryAfter,
} from "../errors";
import type { ProviderId } from "../types";

/** Объединяет внешний AbortSignal с внутренним таймаутом. */
export function withTimeout(signal: AbortSignal | undefined, timeoutMs: number): AbortSignal {
  const controller = new AbortController();
  const timer = setTimeout(
    () => controller.abort(new DOMException("Timeout", "TimeoutError")),
    timeoutMs,
  );
  signal?.addEventListener("abort", () => controller.abort(signal.reason), { once: true });
  controller.signal.addEventListener("abort", () => clearTimeout(timer), { once: true });
  return controller.signal;
}

/** fetch с переводом HTTP- и сетевых ошибок в LlmError. */
export async function providerFetch(
  provider: ProviderId,
  input: string,
  init: RequestInit,
): Promise<Response> {
  let response: Response;
  try {
    response = await fetch(input, init);
  } catch (error) {
    if (isAbortError(error)) {
      throw new LlmError("timeout", { provider, cause: error });
    }
    throw new LlmError("network", { provider, cause: error, detail: (error as Error).message });
  }
  if (!response.ok) {
    const body = await response.text().catch(() => "");
    const kind = kindFromStatus(response.status, body);
    throw new LlmError(kind, {
      provider,
      status: response.status,
      retryAfterMs: parseRetryAfter(response.headers.get("retry-after")),
      detail: extractErrorDetail(body),
    });
  }
  return response;
}
