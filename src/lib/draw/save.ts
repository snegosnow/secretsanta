import { drawHistory } from "@/lib/storage";
import type { DrawAssignment, DrawParticipant } from "@/lib/storage/schema";
import { createId } from "@/lib/utils/id";

export interface SaveDrawInput {
  title?: string;
  budget?: number;
  participants: DrawParticipant[];
  assignments: DrawAssignment[];
}

/** Вынесено из компонента: Date.now()/createId нельзя вызывать в теле рендера. */
export function saveDraw(input: SaveDrawInput): string {
  const id = createId("draw");
  drawHistory.add({
    id,
    createdAt: Date.now(),
    title: input.title,
    budget: input.budget,
    participants: input.participants,
    assignments: input.assignments,
    revealed: [],
  });
  return id;
}

export function markRevealed(drawId: string, participantId: string, revealed: string[]): void {
  drawHistory.update(drawId, { revealed: [...new Set([...revealed, participantId])] });
}
