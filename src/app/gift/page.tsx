"use client";

import * as React from "react";
import { Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";

import type { GiftApiResponse } from "@/app/api/gift/route";
import { Badge, Button } from "@/components/ui";
import { IdeaImage } from "@/components/gift/idea-image";
import { Input, Textarea } from "@/components/ui/input";
import { saveGiftIdea } from "@/lib/gift/save";
import type { GiftIdeaOption } from "@/lib/storage/schema";
import { formatUzs, parseUzsInput } from "@/lib/utils/currency";

const MAX_CLARIFICATIONS = 3;

interface Clarification {
  question: string;
  answer: string;
}

type Step =
  | { kind: "form" }
  | { kind: "loading" }
  | { kind: "clarify"; questions: string[]; answeredSoFar: Clarification[] }
  | { kind: "ideas"; ideas: GiftIdeaOption[] }
  | { kind: "error"; message: string };

export default function GiftPage() {
  const [budgetInput, setBudgetInput] = React.useState("150000");
  const [query, setQuery] = React.useState("");
  const [step, setStep] = React.useState<Step>({ kind: "form" });
  const [answer, setAnswer] = React.useState("");
  const [savedIds, setSavedIds] = React.useState<Set<string>>(new Set());
  const [allClarifications, setAllClarifications] = React.useState<Clarification[]>([]);

  const budget = parseUzsInput(budgetInput);

  async function callApi(clarifications: Clarification[], forceFinal: boolean) {
    setStep({ kind: "loading" });
    try {
      const res = await fetch("/api/gift", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ budget, query, clarifications, forceFinal }),
      });
      const data = (await res.json()) as GiftApiResponse;
      if (!data.ok || !data.result) {
        setStep({
          kind: "error",
          message: data.error ?? "Не удалось получить идеи. Попробуйте ещё раз.",
        });
        return;
      }
      if (data.fallbacks && data.fallbacks.length > 0) {
        toast.info(
          `Переключились на ${data.fallbacks.at(-1)?.to === "groq" ? "Groq" : "Gemini"} из-за сбоя провайдера`,
        );
      }
      if (data.result.type === "clarify" && clarifications.length < MAX_CLARIFICATIONS) {
        setStep({
          kind: "clarify",
          questions: data.result.questions,
          answeredSoFar: clarifications,
        });
      } else if (data.result.type === "ideas") {
        setStep({ kind: "ideas", ideas: data.result.ideas });
      } else {
        // Лимит уточнений исчерпан, но AI всё ещё просит вопросы — запрашиваем финал принудительно.
        void callApi(clarifications, true);
      }
    } catch {
      setStep({
        kind: "error",
        message: "Нет связи с сервером. Проверьте соединение и попробуйте снова.",
      });
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!budget || !query.trim()) {
      toast.error("Укажите бюджет и хотя бы короткое описание получателя");
      return;
    }
    setAllClarifications([]);
    void callApi([], false);
  }

  function handleAnswer(e: React.FormEvent) {
    e.preventDefault();
    if (step.kind !== "clarify") return;
    const [question, ...rest] = step.questions;
    const next = [...step.answeredSoFar, { question, answer: answer.trim() || "не указано" }];
    setAnswer("");
    setAllClarifications(next);
    if (rest.length > 0 && next.length < MAX_CLARIFICATIONS) {
      setStep({ kind: "clarify", questions: rest, answeredSoFar: next });
      return;
    }
    void callApi(next, next.length >= MAX_CLARIFICATIONS);
  }

  function saveIdea(idea: GiftIdeaOption) {
    saveGiftIdea({ budget, query, clarifications: allClarifications, idea });
    setSavedIds((prev) => new Set(prev).add(idea.title));
    toast.success("Идея сохранена в историю");
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-4 py-10 sm:px-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Подобрать подарок</h1>
        <p className="mt-1 text-sm text-(--color-muted)">
          Укажите бюджет и расскажите, кому дарите
        </p>
      </header>

      {step.kind === "form" || step.kind === "error" ? (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Бюджет (сум)
            <Input
              inputMode="numeric"
              value={budgetInput}
              onChange={(e) => setBudgetInput(e.target.value)}
              placeholder="150000"
            />
            {budget > 0 && (
              <span className="text-xs font-normal text-(--color-muted)">{formatUzs(budget)}</span>
            )}
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Кому дарите / что известно
            <Textarea
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Коллега, любит кофе и настольные игры"
              rows={3}
            />
          </label>
          {step.kind === "error" && <p className="text-sm text-(--color-danger)">{step.message}</p>}
          <Button type="submit" className="self-start">
            <Sparkles className="h-4 w-4" aria-hidden /> Подобрать идеи
          </Button>
        </form>
      ) : null}

      {step.kind === "loading" && (
        <div className="flex items-center gap-2 text-sm text-(--color-muted)">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> AI подбирает варианты…
        </div>
      )}

      {step.kind === "clarify" && (
        <form
          onSubmit={handleAnswer}
          className="flex flex-col gap-3 rounded-(--radius-lg) border border-(--color-border) bg-(--color-surface) p-5"
        >
          <p className="text-sm font-medium">{step.questions[0]}</p>
          <Input
            autoFocus
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            placeholder="Ваш ответ"
          />
          <div className="flex gap-2">
            <Button type="submit" size="sm">
              Ответить
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => void callApi(step.answeredSoFar, true)}
            >
              Пропустить и показать идеи
            </Button>
          </div>
        </form>
      )}

      {step.kind === "ideas" && (
        <div className="flex flex-col gap-3">
          {step.ideas.map((idea) => (
            <div
              key={idea.title}
              className="flex flex-col gap-2 rounded-(--radius-lg) border border-(--color-border) bg-(--color-surface) p-4"
            >
              <IdeaImage title={idea.title} imageQuery={idea.imageQuery} />
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-semibold">{idea.title}</h3>
                {idea.estimatedPrice !== undefined && (
                  <Badge tone="accent">{formatUzs(idea.estimatedPrice)}</Badge>
                )}
              </div>
              <p className="text-sm text-(--color-muted)">{idea.description}</p>
              <Button
                size="sm"
                variant="secondary"
                className="self-start"
                disabled={savedIds.has(idea.title)}
                onClick={() => saveIdea(idea)}
              >
                {savedIds.has(idea.title) ? "Сохранено" : "Сохранить в историю"}
              </Button>
            </div>
          ))}
          <Button
            variant="ghost"
            size="sm"
            className="self-start"
            onClick={() => setStep({ kind: "form" })}
          >
            Подобрать заново
          </Button>
        </div>
      )}
    </div>
  );
}
