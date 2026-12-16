import { z } from "zod";

export const CURRENCY = "UZS" as const;

export const clarificationSchema = z.object({ question: z.string(), answer: z.string() });

export const giftIdeaOptionSchema = z.object({
  title: z.string().min(1),
  description: z.string().min(1),
  estimatedPrice: z.number().nonnegative().optional(),
  imageQuery: z.string().min(1).optional(),
});

export const giftIdeaEntrySchema = z.object({
  id: z.string().min(1),
  createdAt: z.number(),
  budget: z.number().nonnegative(),
  currency: z.literal(CURRENCY),
  query: z.string(),
  clarifications: z.array(clarificationSchema),
  ideas: z.array(giftIdeaOptionSchema),
});

export const drawParticipantSchema = z.object({ id: z.string().min(1), name: z.string().min(1) });

export const drawAssignmentSchema = z.object({ giverId: z.string(), receiverId: z.string() });

export const drawEntrySchema = z.object({
  id: z.string().min(1),
  createdAt: z.number(),
  title: z.string().optional(),
  budget: z.number().nonnegative().optional(),
  participants: z.array(drawParticipantSchema).min(3),
  assignments: z.array(drawAssignmentSchema),
  revealed: z.array(z.string()),
});

export type Clarification = z.infer<typeof clarificationSchema>;
export type GiftIdeaOption = z.infer<typeof giftIdeaOptionSchema>;
export type GiftIdeaEntry = z.infer<typeof giftIdeaEntrySchema>;
export type DrawParticipant = z.infer<typeof drawParticipantSchema>;
export type DrawAssignment = z.infer<typeof drawAssignmentSchema>;
export type DrawEntry = z.infer<typeof drawEntrySchema>;
