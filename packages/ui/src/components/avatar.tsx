import { Avatar as AvatarPrimitive } from 'radix-ui';
import { cn } from '../cn';

/* Agent avatars: a colored tile with an initial (wireframe c1–c6), or an image. These six colors
   identify agents, not states, so they never appear in charts next to status colors. */
export const AVATAR_COLORS = [
  '#6d5bd0',
  '#0b7f71',
  '#b3561f',
  '#2f6fd6',
  '#b8458c',
  '#5b7083',
] as const;

/** Stable color for a name, so an agent keeps its color everywhere. */
export function avatarColor(name: string): string {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return AVATAR_COLORS[h % AVATAR_COLORS.length] ?? AVATAR_COLORS[0];
}

export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  const first = parts[0]?.[0] ?? '';
  const second = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? '') : '';
  return (first + second).toUpperCase();
}

const sizes = {
  sm: 'size-5 text-[9.5px] rounded-[6px]',
  md: 'size-7 text-[11px] rounded-[8px]',
  lg: 'size-9 text-sm rounded-[10px]',
} as const;

export interface AvatarProps {
  name: string;
  src?: string;
  /** Override the color (otherwise derived from the name). */
  color?: string;
  size?: keyof typeof sizes;
  className?: string;
}

export function Avatar({ name, src, color, size = 'md', className }: AvatarProps) {
  return (
    <AvatarPrimitive.Root
      data-slot="avatar"
      className={cn(
        'inline-grid flex-none place-items-center overflow-hidden font-bold text-white',
        sizes[size],
        className,
      )}
      style={{ backgroundColor: color ?? avatarColor(name) }}
      title={name}
    >
      {src ? (
        <AvatarPrimitive.Image src={src} alt={name} className="size-full object-cover" />
      ) : null}
      <AvatarPrimitive.Fallback>
        <span aria-hidden>{initialsOf(name).slice(0, size === 'sm' ? 1 : 2)}</span>
        <span className="sr-only">{name}</span>
      </AvatarPrimitive.Fallback>
    </AvatarPrimitive.Root>
  );
}

export interface AvatarStackProps {
  people: ReadonlyArray<{ name: string; src?: string; color?: string }>;
  /** Show at most this many, then “+N”. */
  max?: number;
  size?: keyof typeof sizes;
  className?: string;
}

export function AvatarStack({ people, max = 4, size = 'sm', className }: AvatarStackProps) {
  const shown = people.slice(0, max);
  const rest = people.length - shown.length;
  return (
    <span
      role="group"
      aria-label={people.map((p) => p.name).join(', ')}
      className={cn('inline-flex flex-none items-center', className)}
    >
      {shown.map((p, i) => (
        <Avatar
          key={`${p.name}-${i}`}
          {...p}
          size={size}
          className={cn('ring-2 ring-surface', i > 0 && '-ml-1.5')}
        />
      ))}
      {rest > 0 ? (
        <span
          aria-hidden
          className={cn(
            '-ml-1.5 inline-grid flex-none place-items-center bg-surface-2 font-semibold text-ink-2 ring-2 ring-surface',
            sizes[size],
          )}
        >
          +{rest}
        </span>
      ) : null}
    </span>
  );
}
