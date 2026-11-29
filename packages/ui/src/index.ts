// @orqivo/ui: the design system. Tokens, theme engine and components arrive in chunk C02.
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** Join class names (shadcn helper): drops falsy values, later Tailwind utilities win conflicts. */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
