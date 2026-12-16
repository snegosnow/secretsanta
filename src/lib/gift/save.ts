import { giftHistory } from "@/lib/storage";
import type { Clarification, GiftIdeaOption } from "@/lib/storage/schema";
import { createId } from "@/lib/utils/id";

export interface SaveGiftIdeaInput {
  budget: number;
  query: string;
  clarifications: Clarification[];
  idea: GiftIdeaOption;
}

/** Вынесено из компонента: React Compiler не допускает Date.now()/crypto в теле рендера. */
export function saveGiftIdea(input: SaveGiftIdeaInput): void {
  giftHistory.add({
    id: createId("gift"),
    createdAt: Date.now(),
    budget: input.budget,
    currency: "UZS",
    query: input.query,
    clarifications: input.clarifications,
    ideas: [input.idea],
  });
}
