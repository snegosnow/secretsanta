import { NextResponse } from "next/server";

import { LlmError } from "@/lib/llm/errors";
import { giftMockResponder } from "@/lib/gift/mock";
import { buildGiftMessages } from "@/lib/gift/prompt";
import { giftAiResponseSchema, giftRequestSchema, type GiftAiResponse } from "@/lib/gift/schema";
import { parseJsonWithSchema } from "@/lib/llm/json";
import { createProviders } from "@/lib/llm/providers";
import { withFallback } from "@/lib/llm/router";
import type { FallbackNotice } from "@/lib/llm/types";
import { readLlmEnv } from "@/lib/server/env";

export interface GiftApiResponse {
  ok: boolean;
  result?: GiftAiResponse;
  provider?: string;
  fallbacks?: FallbackNotice[];
  error?: string;
}

export async function POST(request: Request): Promise<NextResponse<GiftApiResponse>> {
  const body = giftRequestSchema.safeParse(await request.json().catch(() => null));
  if (!body.success) {
    return NextResponse.json(
      { ok: false, error: "Некорректный запрос: укажите бюджет и описание." },
      { status: 400 },
    );
  }

  const env = readLlmEnv();
  const providers = createProviders(env, giftMockResponder);
  const messages = buildGiftMessages(body.data);

  try {
    const { result, provider, fallbacks } = await withFallback(
      { providers, task: "generate", mode: "auto", signal: request.signal },
      async (attempt) => {
        const completion = await attempt.provider.complete({
          messages,
          json: true,
          temperature: 0.7,
          signal: request.signal,
        });
        const parsed = parseJsonWithSchema(completion.text, giftAiResponseSchema);
        if (!parsed.ok) {
          throw new LlmError("invalid_output", { provider: attempt.id, detail: parsed.error });
        }
        return parsed.data;
      },
    );
    return NextResponse.json({ ok: true, result, provider, fallbacks });
  } catch (error) {
    const llmError =
      error instanceof LlmError ? error : new LlmError("server", { detail: String(error) });
    return NextResponse.json({ ok: false, error: llmError.message }, { status: 200 });
  }
}
