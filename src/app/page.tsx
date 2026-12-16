import Link from "next/link";
import { Gift, History, Shuffle } from "lucide-react";

export default function HomePage() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-10 px-4 py-12 sm:px-6">
      <header className="text-center">
        <h1 className="text-3xl font-semibold tracking-tight">Тайный Санта</h1>
        <p className="mt-2 text-sm text-(--color-muted)">
          Подберите идею подарка по бюджету или проведите честную жеребьёвку участников
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2">
        <Link
          href="/gift"
          className="group flex flex-col gap-3 rounded-(--radius-lg) border border-(--color-border) bg-(--color-surface) p-6 transition-colors hover:border-(--color-accent)"
        >
          <Gift className="h-8 w-8 text-(--color-accent)" aria-hidden />
          <div>
            <h2 className="text-lg font-semibold">Подобрать подарок</h2>
            <p className="mt-1 text-sm text-(--color-muted)">
              Укажите бюджет и расскажите, кому дарите — AI предложит идеи
            </p>
          </div>
        </Link>

        <Link
          href="/draw"
          className="group flex flex-col gap-3 rounded-(--radius-lg) border border-(--color-border) bg-(--color-surface) p-6 transition-colors hover:border-(--color-accent)"
        >
          <Shuffle className="h-8 w-8 text-(--color-accent)" aria-hidden />
          <div>
            <h2 className="text-lg font-semibold">Провести жеребьёвку</h2>
            <p className="mt-1 text-sm text-(--color-muted)">
              Добавьте участников — каждый узнает только своего получателя
            </p>
          </div>
        </Link>
      </div>

      <Link
        href="/history"
        className="mx-auto flex items-center gap-2 text-sm text-(--color-muted) hover:text-(--color-text)"
      >
        <History className="h-4 w-4" aria-hidden />
        История сохранённых идей и жеребьёвок
      </Link>
    </div>
  );
}
