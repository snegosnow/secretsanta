import type { CompleteOptions } from "@/lib/llm/providers/types";

/**
 * Детерминированный mock-ответ для LLM_MOCK=1: если в запросе ещё нет
 * уточнений и описание короткое (< 4 слов) — задаёт вопросы, иначе сразу
 * отдаёт идеи. Позволяет тестировать оба пути без реальных ключей.
 */
export function giftMockResponder(options: CompleteOptions): string {
  const userMessage = options.messages.find((m) => m.role === "user")?.content ?? "";
  const hasClarifications = /Уточнения:/.test(userMessage);
  const forceFinal = /финальные идеи/.test(userMessage);
  const descriptionMatch = /Описание получателя: (.*)/.exec(userMessage);
  const wordCount = (descriptionMatch?.[1] ?? "").trim().split(/\s+/).filter(Boolean).length;

  if (!forceFinal && !hasClarifications && wordCount < 4) {
    return JSON.stringify({
      type: "clarify",
      questions: ["Это мужчина или женщина?", "Какие у него увлечения или хобби?"],
    });
  }

  return JSON.stringify({
    type: "ideas",
    ideas: [
      {
        title: "Термокружка с гравировкой",
        description: "Практичный подарок на каждый день, подходит почти всем.",
        estimatedPrice: 90000,
        imageQuery: "thermos mug",
      },
      {
        title: "Настольная игра",
        description: "Повод собраться компанией, подходит для совместного досуга.",
        estimatedPrice: 120000,
        imageQuery: "board game",
      },
      {
        title: "Набор для чая/кофе",
        description: "Универсальный и приятный подарок в рамках бюджета.",
        estimatedPrice: 80000,
        imageQuery: "coffee set",
      },
    ],
  });
}
