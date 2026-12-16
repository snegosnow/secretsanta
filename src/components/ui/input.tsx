import * as React from "react";

import { cn } from "@/lib/utils/cn";

const fieldClasses = cn(
  "neo-inset w-full rounded-(--radius-sm) border-none px-3 py-2 text-sm text-(--color-text)",
  "placeholder:text-(--color-muted) focus-visible:outline-2 focus-visible:outline-(--color-accent)",
  "disabled:cursor-not-allowed disabled:opacity-50",
);

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(function Input({ className, ...props }, ref) {
  return <input ref={ref} className={cn(fieldClasses, className)} {...props} />;
});
Input.displayName = "Input";

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(function Textarea({ className, ...props }, ref) {
  return (
    <textarea ref={ref} className={cn(fieldClasses, "min-h-24 resize-y", className)} {...props} />
  );
});
Textarea.displayName = "Textarea";
