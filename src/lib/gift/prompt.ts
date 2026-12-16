import type { LlmMessage } from "@/lib/llm/providers/types";

import type { GiftRequest } from "./schema";

const SYSTEM_PROMPT = `Ты — помощник по подбору подарков для игры «Тайный Санта» в Узбекистане. Отвечай строго на русском языке.

Тебе дают бюджет в узбекских сумах (UZS) и описание получателя (может быть коротким). Твоя задача — вернуть ОДИН JSON-объект без пояснений вне JSON, одной из двух форм:

1. Если информации недостаточно, чтобы предложить конкретные идеи (неизвестны интересы, пол, возраст, повод) — верни:
{"type":"clarify","questions":["вопрос 1","вопрос 2"]}
Не больше 3 вопросов, только по существу, каждый — короткое прямое предложение.

2. Если информации достаточно (или тебя явно попросили дать финальный ответ) — верни 3–5 идей:
{"type":"ideas","ideas":[{"title":"Название подарка","description":"Почему подходит, 1-2 предложения","estimatedPrice":120000,"imageQuery":"gaming mouse pad"}]}
estimatedPrice — целое число в сумах, не выше указанного бюджета. Идеи должны быть конкретными и покупаемыми, без общих фраз вроде «что-то приятное». Не повторяй одну и ту же идею разными словами.
imageQuery — короткий предметный запрос на АНГЛИЙСКОМ языке (1-3 слова) для поиска фото товара на Unsplash, например "thermos mug", "leather wallet", "wireless headphones". Называй конкретный предмет, без брендов и без слов вроде "gift"/"present".

Никогда не возвращай текст вне JSON и не оборачивай его в \`\`\`.`;

export function buildGiftMessages(request: GiftRequest): LlmMessage[] {
  const lines = [
    `Бюджет: ${request.budget.toLocaleString("ru-RU")} сум.`,
    `Описание получателя: ${request.query}`,
  ];
  if (request.clarifications.length > 0) {
    lines.push("Уточнения:");
    for (const c of request.clarifications) {
      lines.push(`— ${c.question} → ${c.answer || "(без ответа)"}`);
    }
  }
  if (request.forceFinal) {
    lines.push(
      "Дай финальные идеи подарка прямо сейчас, даже если каких-то деталей не хватает — не задавай больше вопросов.",
    );
  }
  return [
    { role: "system", content: SYSTEM_PROMPT },
    { role: "user", content: lines.join("\n") },
  ];
}
