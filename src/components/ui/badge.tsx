import * as React from "react";

import { cn } from "@/lib/utils/cn";

const TONE_CLASSES = {
  neutral: "bg-(--color-surface-2) text-(--color-muted)",
  success: "bg-(--color-success)/15 text-(--color-success)",
  danger: "bg-(--color-danger)/15 text-(--color-danger)",
  accent: "bg-(--color-accent)/15 text-(--color-accent)",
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
