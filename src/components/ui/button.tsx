import * as React from "react";
import { Slot } from "radix-ui";

import { cn } from "@/lib/utils/cn";

const VARIANT_CLASSES = {
  primary: "bg-(--color-accent) text-(--color-accent-fg) hover:opacity-90",
  secondary: "bg-(--color-surface-2) text-(--color-text) hover:bg-(--color-border)",
  ghost: "bg-transparent text-(--color-text) hover:bg-(--color-surface-2)",
  danger: "bg-(--color-danger) text-white hover:opacity-90",
} as const;

const SIZE_CLASSES = {
  sm: "h-8 px-3 text-sm gap-1.5",
  md: "h-10 px-4 text-sm gap-2",
  lg: "h-12 px-5 text-base gap-2",
} as const;

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: keyof typeof VARIANT_CLASSES;
  size?: keyof typeof SIZE_CLASSES;
  /** Рендерит стили на единственном дочернем элементе (например, next/link) вместо <button>. */
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant = "primary", size = "md", type = "button", asChild, ...props },
  ref,
) {
  const Comp = asChild ? Slot.Root : "button";
  return (
    <Comp
      ref={ref}
      {...(asChild ? {} : { type })}
      className={cn(
        "inline-flex items-center justify-center rounded-(--radius-sm) font-medium select-none",
        "transition-colors duration-150 disabled:pointer-events-none disabled:opacity-50",
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className,
      )}
      {...props}
    />
  );
});

Button.displayName = "Button";
