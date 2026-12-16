import type { z } from "zod";

/**
 * Достаёт JSON из ответа модели: убирает ```-ограждения и текст вокруг,
 * находит первый сбалансированный объект или массив.
 */
export function extractJson(text: string): unknown {
  const trimmed = text.trim();
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(trimmed);
  const candidate = fenced?.[1]?.trim() ?? trimmed;
  try {
    return JSON.parse(candidate);
  } catch {
    const start = candidate.search(/[[{]/);
    if (start === -1) throw new SyntaxError("В ответе нет JSON");
    const end = findBalancedEnd(candidate, start);
    if (end === -1) throw new SyntaxError("JSON в ответе оборван");
    return JSON.parse(candidate.slice(start, end + 1));
  }
}

function findBalancedEnd(text: string, start: number): number {
  const stack: string[] = [];
  let inString = false;
  let escaped = false;
  for (let i = start; i < text.length; i += 1) {
    const ch = text[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === "{" || ch === "[") stack.push(ch === "{" ? "}" : "]");
    else if (ch === "}" || ch === "]") {
      if (stack.pop() !== ch) return -1;
      if (stack.length === 0) return i;
    }
  }
  return -1;
}

export type JsonParseResult<T> = { ok: true; data: T } | { ok: false; error: string };

export function parseJsonWithSchema<T>(text: string, schema: z.ZodType<T>): JsonParseResult<T> {
  let raw: unknown;
  try {
    raw = extractJson(text);
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Невалидный JSON" };
  }
  const parsed = schema.safeParse(raw);
  if (parsed.success) return { ok: true, data: parsed.data };
  const issues = parsed.error.issues
    .slice(0, 5)
    .map((issue) => `${issue.path.join(".") || "(корень)"}: ${issue.message}`)
    .join("; ");
  return { ok: false, error: issues };
}
