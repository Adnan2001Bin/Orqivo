import { Switch } from 'radix-ui';
import type { ComponentProps } from 'react';
import { cn } from '../cn';

/** On/off switch. Classic: knob. Phoenix: pill with a glowing accent bar (components.css). */
export function Toggle({ className, ...props }: ComponentProps<typeof Switch.Root>) {
  return (
    <Switch.Root data-slot="toggle" className={cn('orq-switch', className)} {...props}>
      <Switch.Thumb className="orq-switch-thumb" />
    </Switch.Root>
  );
}
