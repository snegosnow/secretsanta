import type { DrawAssignment, DrawParticipant } from "@/lib/storage/schema";

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

function shuffle<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/**
 * Случайно распределяет «кто кому дарит» без самоподарков. Строит один
 * случайный порядок участников и сдвигает его на шаг k, взаимно простой с
 * числом участников — это даёт один сплошной цикл дарения вместо нескольких
 * пар «подарили друг другу», что иначе возможно при произвольном сдвиге.
 */
export function assign(participants: DrawParticipant[]): DrawAssignment[] {
  const n = participants.length;
  if (n < 3) {
    throw new Error("Для жеребьёвки нужно минимум 3 участника");
  }
  const order = shuffle(participants);
  const steps = Array.from({ length: n - 1 }, (_, i) => i + 1).filter((k) => gcd(k, n) === 1);
  const step = steps[Math.floor(Math.random() * steps.length)];

  return order.map((giver, i) => ({ giverId: giver.id, receiverId: order[(i + step) % n].id }));
}
