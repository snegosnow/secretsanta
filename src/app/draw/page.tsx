"use client";

import * as React from "react";
import { Eye, EyeOff, Plus, Shuffle, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Badge, Button } from "@/components/ui";
import { Input } from "@/components/ui/input";
import { assign } from "@/lib/draw/assign";
import { markRevealed, saveDraw } from "@/lib/draw/save";
import type { DrawAssignment, DrawParticipant } from "@/lib/storage/schema";
import { formatUzs, parseUzsInput } from "@/lib/utils/currency";
import { createId } from "@/lib/utils/id";

type Phase =
  | { kind: "setup" }
  | { kind: "pick"; candidateId: string | null }
  | { kind: "confirm-repeat"; candidateId: string }
  | { kind: "reveal"; participantId: string };

interface DrawResult {
  id: string;
  title: string;
  budget: number;
  participants: DrawParticipant[];
  assignments: DrawAssignment[];
}

export default function DrawPage() {
  const [names, setNames] = React.useState<string[]>(["", "", ""]);
  const [title, setTitle] = React.useState("");
  const [budgetInput, setBudgetInput] = React.useState("");
  const [result, setResult] = React.useState<DrawResult | null>(null);
  const [revealed, setRevealed] = React.useState<Set<string>>(new Set());
  const [phase, setPhase] = React.useState<Phase>({ kind: "setup" });

  function updateName(index: number, value: string) {
    setNames((prev) => prev.map((n, i) => (i === index ? value : n)));
  }

  function addNameField() {
    setNames((prev) => [...prev, ""]);
  }

  function removeNameField(index: number) {
    setNames((prev) => prev.filter((_, i) => i !== index));
  }

  function startDraw(e: React.FormEvent) {
    e.preventDefault();
    const cleanNames = names.map((n) => n.trim()).filter(Boolean);
    if (cleanNames.length < 3) {
      toast.error("Добавьте минимум 3 участников");
      return;
    }
    if (new Set(cleanNames).size !== cleanNames.length) {
      toast.error("Имена участников не должны повторяться");
      return;
    }
    const participants: DrawParticipant[] = cleanNames.map((name) => ({ id: createId("p"), name }));
    const assignments = assign(participants);
    const budget = parseUzsInput(budgetInput);
    const id = saveDraw({
      title: title.trim() || undefined,
      budget: budget || undefined,
      participants,
      assignments,
    });
    setResult({ id, title: title.trim(), budget, participants, assignments });
    setRevealed(new Set());
    setPhase({ kind: "pick", candidateId: null });
  }

  function resetAll() {
    setResult(null);
    setPhase({ kind: "setup" });
  }

  function receiverFor(giverId: string): DrawParticipant | undefined {
    if (!result) return undefined;
    const assignment = result.assignments.find((a) => a.giverId === giverId);
    return result.participants.find((p) => p.id === assignment?.receiverId);
  }

  function requestReveal(participantId: string) {
    if (revealed.has(participantId)) {
      setPhase({ kind: "confirm-repeat", candidateId: participantId });
    } else {
      setPhase({ kind: "reveal", participantId });
    }
  }

  function confirmReveal(participantId: string) {
    setPhase({ kind: "reveal", participantId });
  }

  function hideAndPass(participantId: string) {
    if (result) {
      setRevealed((prev) => new Set(prev).add(participantId));
      markRevealed(result.id, participantId, [...revealed, participantId]);
    }
    setPhase({ kind: "pick", candidateId: null });
  }

  if (!result) {
    return (
      <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-4 py-10 sm:px-6">
        <header>
          <h1 className="text-2xl font-semibold tracking-tight">Провести жеребьёвку</h1>
          <p className="mt-1 text-sm text-(--color-muted)">
            Добавьте участников — результат увидит каждый только о себе
          </p>
        </header>

        <form onSubmit={startDraw} className="flex flex-col gap-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5 text-sm font-medium">
              Название (необязательно)
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Новогодний Тайный Санта"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-medium">
              Бюджет, сум (необязательно)
              <Input
                inputMode="numeric"
                value={budgetInput}
                onChange={(e) => setBudgetInput(e.target.value)}
                placeholder="150000"
              />
            </label>
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium">Участники (минимум 3)</span>
            {names.map((name, i) => (
              <div key={i} className="flex gap-2">
                <Input
                  value={name}
                  onChange={(e) => updateName(i, e.target.value)}
                  placeholder={`Участник ${i + 1}`}
                />
                {names.length > 3 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => removeNameField(i)}
                    aria-label="Удалить"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden />
                  </Button>
                )}
              </div>
            ))}
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="self-start"
              onClick={addNameField}
            >
              <Plus className="h-4 w-4" aria-hidden /> Добавить участника
            </Button>
          </div>

          <Button type="submit" className="self-start">
            <Shuffle className="h-4 w-4" aria-hidden /> Провести жеребьёвку
          </Button>
        </form>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-4 py-10 sm:px-6">
      <header>
        <h1 className="text-xl font-semibold">{result.title || "Жеребьёвка проведена"}</h1>
        {result.budget > 0 && <Badge tone="accent">Бюджет {formatUzs(result.budget)}</Badge>}
      </header>

      {phase.kind === "pick" && (
        <div className="flex flex-col gap-3">
          <p className="text-sm text-(--color-muted)">
            Передавайте устройство по кругу. Выберите, кто вы, чтобы увидеть своего получателя.
          </p>
          <div className="flex flex-col gap-2">
            {result.participants.map((p) => (
              <Button
                key={p.id}
                variant="secondary"
                className="justify-between"
                onClick={() => requestReveal(p.id)}
              >
                {p.name}
                {revealed.has(p.id) ? (
                  <Eye className="h-4 w-4 opacity-60" aria-hidden />
                ) : (
                  <EyeOff className="h-4 w-4 opacity-30" aria-hidden />
                )}
              </Button>
            ))}
          </div>
          <Button variant="ghost" size="sm" className="self-start" onClick={resetAll}>
            Провести новую жеребьёвку
          </Button>
        </div>
      )}

      {phase.kind === "confirm-repeat" && (
        <div className="flex flex-col gap-4 rounded-(--radius-lg) border border-(--color-border) bg-(--color-surface) p-5">
          <p className="text-sm">
            Вы уже смотрели результат для «
            {result.participants.find((p) => p.id === phase.candidateId)?.name}». Показать ещё раз?
          </p>
          <div className="flex gap-2">
            <Button size="sm" onClick={() => confirmReveal(phase.candidateId)}>
              Да, показать
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setPhase({ kind: "pick", candidateId: null })}
            >
              Отмена
            </Button>
          </div>
        </div>
      )}

      {phase.kind === "reveal" && (
        <RevealCard
          giver={result.participants.find((p) => p.id === phase.participantId)}
          receiver={receiverFor(phase.participantId)}
          onHide={() => hideAndPass(phase.participantId)}
        />
      )}
    </div>
  );
}

function RevealCard({
  giver,
  receiver,
  onHide,
}: {
  giver?: DrawParticipant;
  receiver?: DrawParticipant;
  onHide: () => void;
}) {
  const [shown, setShown] = React.useState(false);

  if (!shown) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-(--radius-lg) border border-(--color-border) bg-(--color-surface) p-8 text-center">
        <p className="text-sm text-(--color-muted)">
          Убедитесь, что экран видите только вы — {giver?.name}.
        </p>
        <Button onClick={() => setShown(true)}>
          <Eye className="h-4 w-4" aria-hidden /> Показать моего получателя
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-4 rounded-(--radius-lg) border border-(--color-border) bg-(--color-surface) p-8 text-center">
      <p className="text-sm text-(--color-muted)">Вы дарите подарок</p>
      <p className="text-2xl font-semibold text-(--color-accent)">{receiver?.name}</p>
      <Button onClick={onHide}>
        <EyeOff className="h-4 w-4" aria-hidden /> Скрыть и передать устройство
      </Button>
    </div>
  );
}
