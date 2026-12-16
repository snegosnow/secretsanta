import { z } from "zod";

export const clarifyResponseSchema = z.object({
  type: z.literal("clarify"),
  questions: z.array(z.string().min(1)).min(1).max(3),
});

export const ideasResponseSchema = z.object({
  type: z.literal("ideas"),
  ideas: z
    .array(
      z.object({
        title: z.string().min(1),
        description: z.string().min(1),
        estimatedPrice: z.number().nonnegative().optional(),
        imageQuery: z.string().min(1).optional(),
      }),
    )
    .min(3)
    .max(5),
});

export const giftAiResponseSchema = z.discriminatedUnion("type", [
  clarifyResponseSchema,
  ideasResponseSchema,
]);

export type GiftAiResponse = z.infer<typeof giftAiResponseSchema>;

export const giftRequestSchema = z.object({
  budget: z.number().positive().max(1_000_000_000),
  query: z.string().min(1).max(2000),
  clarifications: z
    .array(z.object({ question: z.string(), answer: z.string() }))
    .max(3)
    .default([]),
  /** true — клиент просит сразу финальные идеи, даже если вопросы ещё остаются. */
  forceFinal: z.boolean().default(false),
});

export type GiftRequest = z.infer<typeof giftRequestSchema>;
