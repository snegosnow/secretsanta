"use client";

import * as React from "react";
import { ChevronDown, ChevronUp, Gift, Shuffle, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Badge, Button } from "@/components/ui";
import { Dialog, DialogClose, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { drawHistory, giftHistory } from "@/lib/storage";
import type { DrawEntry, GiftIdeaEntry } from "@/lib/storage/schema";
import { formatUzs } from "@/lib/utils/currency";

function formatDate(ms: number): string {
  return new Date(ms).toLocaleString("ru-RU", {
    day: "2-digit",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function EmptyState({ text }: { text: string }) {
  return (
    <p className="rounded-(--radius-md) border border-dashed border-(--color-border) p-6 text-center text-sm text-(--color-muted)">
      {text}
    </p>
  );
}

function ClearAllButton({ label, onConfirm }: { label: string; onConfirm: () => void }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm">
          <Trash2 className="h-4 w-4" aria-hidden /> {label}
        </Button>
      </DialogTrigger>
      <DialogContent
        title="Очистить историю?"
        description="Действие необратимо — все записи этого раздела будут удалены."
      >
        <div className="flex justify-end gap-2">
          <DialogClose asChild>
            <Button variant="ghost" size="sm">
              Отмена
            </Button>
          </DialogClose>
          <DialogClose asChild>
            <Button variant="danger" size="sm" onClick={onConfirm}>
              Очистить
            </Button>
          </DialogClose>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function GiftHistorySection() {
  const [items, setItems] = React.useState<GiftIdeaEntry[]>([]);
  const [openId, setOpenId] = React.useState<string | null>(null);

  const refresh = React.useCallback(() => setItems(giftHistory.list()), []);
  React.useEffect(() => {
    const timer = setTimeout(refresh, 0);
    return () => clearTimeout(timer);
  }, [refresh]);

  function remove(id: string) {
    giftHistory.remove(id);
    refresh();
    toast.success("Запись удалена");
  }

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <Gift className="h-5 w-5 text-(--color-accent)" aria-hidden /> Идеи подарков
        </h2>
        {items.length > 0 && (
          <ClearAllButton
            label="Очистить"
            onConfirm={() => {
              giftHistory.clear();
              refresh();
            }}
          />
        )}
      </div>

      {items.length === 0 ? (
        <EmptyState text="Пока нет сохранённых идей. Подберите подарок на странице «Подобрать подарок»." />
      ) : (
        <ul className="flex flex-col gap-2">
          {items.map((entry) => {
            const isOpen = openId === entry.id;
            return (
              <li
                key={entry.id}
                className="rounded-(--radius-lg) border border-(--color-border) bg-(--color-surface) p-4"
              >
                <button
                  type="button"
                  className="flex w-full items-center justify-between gap-2 text-left"
                  onClick={() => setOpenId(isOpen ? null : entry.id)}
                >
                  <span>
                    <span className="font-medium">{entry.query || "Без описания"}</span>
                    <span className="ml-2 text-xs text-(--color-muted)">
                      {formatDate(entry.createdAt)}
                    </span>
                  </span>
                  <span className="flex items-center gap-2">
                    <Badge tone="accent">{formatUzs(entry.budget)}</Badge>
                    {isOpen ? (
                      <ChevronUp className="h-4 w-4" aria-hidden />
                    ) : (
                      <ChevronDown className="h-4 w-4" aria-hidden />
                    )}
                  </span>
                </button>
                {isOpen && (
                  <div className="mt-3 flex flex-col gap-2 border-t border-(--color-border) pt-3">
                    {entry.ideas.map((idea) => (
                      <div key={idea.title} className="text-sm">
                        <span className="font-medium">{idea.title}</span> — {idea.description}
                        {idea.estimatedPrice !== undefined && (
                          <span className="text-(--color-muted)">
                            {" "}
                            ({formatUzs(idea.estimatedPrice)})
                          </span>
                        )}
                      </div>
                    ))}
                    <Button
                      variant="ghost"
                      size="sm"
                      className="self-start"
                      onClick={() => remove(entry.id)}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden /> Удалить запись
                    </Button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function DrawHistorySection() {
  const [items, setItems] = React.useState<DrawEntry[]>([]);
  const [openId, setOpenId] = React.useState<string | null>(null);

  const refresh = React.useCallback(() => setItems(drawHistory.list()), []);
  React.useEffect(() => {
    const timer = setTimeout(refresh, 0);
    return () => clearTimeout(timer);
  }, [refresh]);

  function remove(id: string) {
    drawHistory.remove(id);
    refresh();
    toast.success("Запись удалена");
  }

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <Shuffle className="h-5 w-5 text-(--color-accent)" aria-hidden /> Жеребьёвки
        </h2>
        {items.length > 0 && (
          <ClearAllButton
            label="Очистить"
            onConfirm={() => {
              drawHistory.clear();
              refresh();
            }}
          />
        )}
      </div>

      {items.length === 0 ? (
        <EmptyState text="Пока нет сохранённых жеребьёвок. Проведите жеребьёвку на странице «Провести жеребьёвку»." />
      ) : (
        <ul className="flex flex-col gap-2">
          {items.map((entry) => {
            const isOpen = openId === entry.id;
            return (
              <li
                key={entry.id}
                className="rounded-(--radius-lg) border border-(--color-border) bg-(--color-surface) p-4"
              >
                <button
                  type="button"
                  className="flex w-full items-center justify-between gap-2 text-left"
                  onClick={() => setOpenId(isOpen ? null : entry.id)}
                >
                  <span>
                    <span className="font-medium">{entry.title || "Без названия"}</span>
                    <span className="ml-2 text-xs text-(--color-muted)">
                      {formatDate(entry.createdAt)}
                    </span>
                  </span>
                  <span className="flex items-center gap-2">
                    <Badge tone="neutral">{entry.participants.length} участников</Badge>
                    {isOpen ? (
                      <ChevronUp className="h-4 w-4" aria-hidden />
                    ) : (
                      <ChevronDown className="h-4 w-4" aria-hidden />
                    )}
                  </span>
                </button>
                {isOpen && (
                  <div className="mt-3 flex flex-col gap-2 border-t border-(--color-border) pt-3 text-sm">
                    <p className="text-(--color-muted)">
                      Участники: {entry.participants.map((p) => p.name).join(", ")}
                    </p>
                    <p className="text-(--color-muted)">
                      Результаты скрыты — узнать их может только сам участник в момент жеребьёвки.
                    </p>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="self-start"
                      onClick={() => remove(entry.id)}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden /> Удалить запись
                    </Button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export default function HistoryPage() {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-8 px-4 py-10 sm:px-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">История</h1>
        <p className="mt-1 text-sm text-(--color-muted)">
          Хранится только в этом браузере, без аккаунта
        </p>
      </header>
      <GiftHistorySection />
      <DrawHistorySection />
    </div>
  );
}
