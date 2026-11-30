import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

/**
 * tailwind-merge only knows Tailwind's default scales. Our preset adds named radius and shadow
 * tokens (preset.css: --radius-card/ctl/in, --shadow-card/pop); without this, `rounded-ctl` and a
 * later `rounded-in` both survive and the CSS order, not the caller, decides.
 */
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      radius: ['card', 'ctl', 'in'],
      shadow: ['card', 'pop'],
    },
  },
});

/** Join class names (shadcn helper): drops falsy values, later Tailwind utilities win conflicts. */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
