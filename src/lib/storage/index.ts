import { createLocalList } from "./local-list";
import { drawEntrySchema, giftIdeaEntrySchema } from "./schema";

export * from "./local-list";
export * from "./schema";

export const giftHistory = createLocalList("secret-santa:gifts", giftIdeaEntrySchema);
export const drawHistory = createLocalList("secret-santa:draws", drawEntrySchema);
