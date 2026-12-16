import { describe, expect, it } from "vitest";

import { giftMockResponder } from "@/lib/gift/mock";
import { buildGiftMessages } from "@/lib/gift/prompt";
import { giftAiResponseSchema } from "@/lib/gift/schema";
import { parseJsonWithSchema } from "@/lib/llm/json";

describe("buildGiftMessages", () => {
  it("включает бюджет, описание и уточнения в сообщение пользователя", () => {
    const messages = buildGiftMessages({
      budget: 150000,
      query: "коллега, любит кофе",
      clarifications: [{ question: "Пол?", answer: "мужчина" }],
      forceFinal: false,
    });
    expect(messages[0].role).toBe("system");
    expect(messages[1].content).toContain("150");
    expect(messages[1].content).toContain("коллега, любит кофе");
    expect(messages[1].content).toContain("Пол?");
    expect(messages[1].content).toContain("мужчина");
  });

  it("добавляет просьбу о финальном ответе при forceFinal", () => {
    const messages = buildGiftMessages({
      budget: 100000,
      query: "брат",
      clarifications: [],
      forceFinal: true,
    });
    expect(messages[1].content).toMatch(/финальные идеи/);
  });
});

describe("giftMockResponder", () => {
  it("задаёт уточняющие вопросы при коротком описании без истории", () => {
    const text = giftMockResponder({
      messages: buildGiftMessages({
        budget: 100000,
        query: "коллега",
        clarifications: [],
        forceFinal: false,
      }),
    });
    const parsed = parseJsonWithSchema(text, giftAiResponseSchema);
    expect(parsed.ok && parsed.data.type).toBe("clarify");
  });

  it("сразу выдаёт идеи при forceFinal", () => {
    const text = giftMockResponder({
      messages: buildGiftMessages({
        budget: 100000,
        query: "коллега",
        clarifications: [],
        forceFinal: true,
      }),
    });
    const parsed = parseJsonWithSchema(text, giftAiResponseSchema);
    expect(parsed.ok && parsed.data.type).toBe("ideas");
    if (parsed.ok && parsed.data.type === "ideas") {
      expect(parsed.data.ideas.length).toBeGreaterThanOrEqual(3);
    }
  });

  it("выдаёт идеи, когда уже есть уточнения", () => {
    const text = giftMockResponder({
      messages: buildGiftMessages({
        budget: 100000,
        query: "коллега",
        clarifications: [{ question: "Пол?", answer: "ж" }],
        forceFinal: false,
      }),
    });
    const parsed = parseJsonWithSchema(text, giftAiResponseSchema);
    expect(parsed.ok && parsed.data.type).toBe("ideas");
  });
});
