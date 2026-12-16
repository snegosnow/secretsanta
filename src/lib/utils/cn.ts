import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** Склеивает классы Tailwind и убирает конфликтующие. */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
