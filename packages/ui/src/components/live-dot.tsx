import { cn } from '../cn';

/** Small green “live” dot. Glows when Effects = Glow. Decorative unless given a label. */
export function LiveDot({ label, className }: { label?: string; className?: string }) {
  return (
    <span
      role={label ? 'status' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cn('inline-block size-[7px] flex-none rounded-full bg-ok glow-live', className)}
    />
  );
}
