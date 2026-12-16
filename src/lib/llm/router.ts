import "server-only";

import type { LlmProvider } from "./providers/types";
import { LlmError } from "./errors";
import type { FallbackNotice, LlmTask, ModelMode, ProviderId } from "./types";

/** Порядок провайдеров по умолчанию для каждой задачи (режим "Авто"). */
const TASK_ORDER: Record<LlmTask, ProviderId[]> = {
  generate: ["gemini", "groq"],
  outline: ["gemini", "groq"],
  style: ["gemini", "groq"],
  edit: ["groq", "gemini"],
  ping: ["gemini", "groq"],
};

/** Храним время окончания cooldown по провайдеру в памяти процесса (одиночный dev/prod-инстанс). */
const cooldowns = new Map<ProviderId, number>();

export function setCooldown(provider: ProviderId, untilMs: number): void {
  cooldowns.set(provider, untilMs);
}

export function getCooldown(provider: ProviderId): number | undefined {
  const until = cooldowns.get(provider);
  if (until === undefined) return undefined;
  if (until <= Date.now()) {
    cooldowns.delete(provider);
    return undefined;
  }
  return until;
}

export function clearCooldowns(): void {
  cooldowns.clear();
}

function orderFor(task: LlmTask, mode: ModelMode): ProviderId[] {
  if (mode === "gemini") return ["gemini", "groq"];
  if (mode === "groq") return ["groq", "gemini"];
  return TASK_ORDER[task];
}

/** Ошибки, при которых имеет смысл пробовать другого провайдера. */
function isFallbackWorthy(error: unknown): boolean {
  if (!(error instanceof LlmError)) return true;
  return error.kind !== "aborted" && error.kind !== "bad_request";
}

export interface RouteContext {
  providers: Record<ProviderId, LlmProvider>;
  task: LlmTask;
  mode: ModelMode;
  /** Явная попытка пользователя без авто-fallback (например, при ручном выборе второй попытки уже нет смысла). */
  signal?: AbortSignal;
}

export interface RouteAttempt {
  provider: LlmProvider;
  id: ProviderId;
}

/** Возвращает упорядоченный список провайдеров, которых стоит попробовать (исключая те, что в cooldown, если есть альтернатива). */
export function planAttempts(ctx: RouteContext): RouteAttempt[] {
  const order = orderFor(ctx.task, ctx.mode);
  const candidates = order
    .map((id) => ({ id, provider: ctx.providers[id] }))
    .filter((c) => c.provider.configured);
  if (candidates.length === 0) {
    // Ни один не настроен — всё равно вернём первый по порядку, чтобы получить осмысленную ошибку no_key.
    return [{ id: order[0], provider: ctx.providers[order[0]] }];
  }
  const available = candidates.filter((c) => getCooldown(c.id) === undefined);
  return (available.length > 0 ? available : candidates).map((c) => ({
    id: c.id,
    provider: c.provider,
  }));
}

/**
 * Выполняет `run` для провайдеров в порядке приоритета, переключаясь на
 * следующего при сбое. Собирает уведомления о переключениях для UI.
 */
export async function withFallback<T>(
  ctx: RouteContext,
  run: (attempt: RouteAttempt) => Promise<T>,
): Promise<{ result: T; provider: ProviderId; fallbacks: FallbackNotice[] }> {
  const attempts = planAttempts(ctx);
  const fallbacks: FallbackNotice[] = [];
  let lastError: unknown;

  for (let i = 0; i < attempts.length; i += 1) {
    const attempt = attempts[i];
    try {
      const result = await run(attempt);
      return { result, provider: attempt.id, fallbacks };
    } catch (error) {
      lastError = error;
      if (error instanceof LlmError && error.kind === "rate_limit") {
        setCooldown(attempt.id, Date.now() + (error.retryAfterMs ?? 60_000));
      }
      const hasNext = i < attempts.length - 1;
      if (!hasNext || !isFallbackWorthy(error)) throw error;
      fallbacks.push({
        from: attempt.id,
        to: attempts[i + 1].id,
        reason: error instanceof LlmError ? error.kind : "server",
        message: error instanceof Error ? error.message : String(error),
      });
    }
  }
  throw lastError ?? new LlmError("server", {});
}
