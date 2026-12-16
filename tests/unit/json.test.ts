import { describe, expect, it } from "vitest";
import { z } from "zod";

import { extractJson, parseJsonWithSchema } from "@/lib/llm/json";

describe("extractJson", () => {
  it("парсит чистый JSON", () => {
    expect(extractJson('{"a":1}')).toEqual({ a: 1 });
  });

  it("достаёт JSON из ```-ограждения с пояснением", () => {
    const text = 'Вот ответ:\n```json\n{"a": [1,2,3]}\n```\nСпасибо.';
    expect(extractJson(text)).toEqual({ a: [1, 2, 3] });
  });

  it("находит сбалансированный объект среди лишнего текста", () => {
    const text = 'Конечно! {"x": {"y": 1}} — вот результат.';
    expect(extractJson(text)).toEqual({ x: { y: 1 } });
  });

  it("бросает ошибку, если JSON оборван", () => {
    expect(() => extractJson('{"a": [1, 2')).toThrow();
  });
});

describe("parseJsonWithSchema", () => {
  const schema = z.object({ title: z.string() });

  it("возвращает ok при валидных данных", () => {
    const result = parseJsonWithSchema('{"title": "Привет"}', schema);
    expect(result).toEqual({ ok: true, data: { title: "Привет" } });
  });

  it("возвращает ok:false с описанием при несовпадении схемы", () => {
    const result = parseJsonWithSchema('{"title": 1}', schema);
    expect(result.ok).toBe(false);
  });
});
