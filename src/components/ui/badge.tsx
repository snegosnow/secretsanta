import * as React from "react";

import { cn } from "@/lib/utils/cn";

const TONE_CLASSES = {
  neutral: "neo-chip text-(--color-muted)",
  success: "neo-chip text-(--color-success)",
  danger: "neo-chip text-(--color-danger)",
  accent: "neo-chip text-(--color-accent)",
} as const;

export function Badge({
  tone = "neutral",
  className,
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & { tone?: keyof typeof TONE_CLASSES }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium",
        TONE_CLASSES[tone],
        className,
      )}
      {...props}
    />
  );
}
