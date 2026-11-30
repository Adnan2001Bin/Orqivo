import type { RuntimeStatus, Settings } from '@orqivo/shared';
import { cn } from '@orqivo/ui';
import { Link } from '@tanstack/react-router';
import { useRuntimeStatus, useSettings } from '@/client';

type Tone = 'ok' | 'warn' | 'bad' | 'muted';

/** Which Claude connection is active, and whether it's healthy. */
export function runtimeLabel(
  runtime: RuntimeStatus | undefined,
  connection: Settings['connection'] | undefined,
): { label: string; tone: Tone } {
  const via =
    connection?.mode === 'claude_code_signin'
      ? 'Claude Code sign-in'
      : connection?.mode === 'cloud_provider'
        ? (connection.provider ?? 'cloud provider').replace(/^./, (c) => c.toUpperCase())
        : 'API key';
  switch (runtime?.state) {
    case 'healthy':
      return { label: `Claude · ${via} · healthy`, tone: 'ok' };
    case 'checking':
      return { label: 'Checking Claude connection…', tone: 'muted' };
    case 'not_signed_in':
      return { label: 'Claude · not signed in', tone: 'warn' };
    case 'not_found':
      return { label: 'Claude Code not found', tone: 'bad' };
    case 'error':
      return { label: 'Claude · connection error', tone: 'bad' };
    default:
      return { label: 'Claude · …', tone: 'muted' };
  }
}

const dot: Record<Tone, string> = {
  ok: 'bg-ok glow-live',
  warn: 'bg-warn',
  bad: 'bg-bad',
  muted: 'bg-ink-2 animate-pulse',
};

export function RuntimePill() {
  const runtime = useRuntimeStatus();
  const settings = useSettings();
  const { label, tone } = runtimeLabel(runtime.data, settings.data?.connection);
  return (
    <Link
      to="/settings/claude"
      title={runtime.data?.message ?? 'Open Settings › Claude connection'}
      aria-label={`${label}. Open Claude connection settings`}
      data-state={runtime.data?.state}
      className={cn(
        'inline-flex h-7 min-w-0 items-center gap-2 rounded-ctl border border-line bg-surface-2 px-3 text-xs text-ink outline-none hover:border-ink-2/50 focus-visible:ring-2 focus-visible:ring-accent',
        tone === 'bad' && 'border-bad/55 text-bad-ink',
        tone === 'warn' && 'border-warn/55 text-warn-ink',
      )}
    >
      <span aria-hidden className={cn('size-2 flex-none rounded-full', dot[tone])} />
      <span className="truncate">{label}</span>
    </Link>
  );
}
