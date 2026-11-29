import { cva, type VariantProps } from 'class-variance-authority';
import { Slot } from 'radix-ui';
import type { ComponentProps } from 'react';
import { cn } from '../cn';

export const buttonVariants = cva(
  'inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-ctl border font-medium transition-[background-color,border-color,color,box-shadow,opacity] disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        primary: 'border-transparent bg-accent text-accent-fg glow-primary hover:brightness-110',
        secondary: 'border-line bg-surface-2 text-ink hover:border-ink-2/50',
        ghost: 'border-transparent bg-transparent text-ink-2 hover:bg-surface-2 hover:text-ink',
        danger: 'border-bad/55 bg-transparent text-bad-ink hover:bg-bad/10',
        stop: 'border-transparent bg-danger text-white hover:brightness-110',
        ok: 'border-transparent bg-ok-solid text-ok-solid-fg hover:brightness-110',
      },
      size: {
        sm: 'h-7 px-2.5 text-xs [&_svg]:size-3.5',
        md: 'h-8 px-3 text-[13px]',
        lg: 'h-10 px-4 text-sm',
      },
    },
    defaultVariants: { variant: 'secondary', size: 'md' },
  },
);

export type ButtonProps = ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    /** Render the child element (e.g. a router Link) with button styles. */
    asChild?: boolean;
  };

export function Button({ className, variant, size, asChild, type, ...props }: ButtonProps) {
  const Comp = asChild ? Slot.Root : 'button';
  return (
    <Comp
      data-slot="button"
      type={asChild ? undefined : (type ?? 'button')}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
}

const iconSizes = { sm: 'size-7 [&_svg]:size-3.5', md: 'size-8', lg: 'size-10' } as const;

export type IconButtonProps = Omit<ButtonProps, 'size' | 'children'> & {
  /** Accessible name: icon buttons have no visible text. */
  label: string;
  icon: React.ReactNode;
  size?: keyof typeof iconSizes;
};

/** Square icon button; round in Phoenix (pill corners). The label is the accessible name and tooltip. */
export function IconButton({
  label,
  icon,
  size = 'md',
  variant,
  className,
  ...props
}: IconButtonProps) {
  return (
    <Button
      aria-label={label}
      title={label}
      variant={variant ?? 'secondary'}
      className={cn('px-0', iconSizes[size], className)}
      {...props}
    >
      {icon}
    </Button>
  );
}
