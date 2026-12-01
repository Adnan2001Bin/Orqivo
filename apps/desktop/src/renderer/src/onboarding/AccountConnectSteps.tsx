// Steps 1 (Orqivo account, mock) and 2 (connect Claude + system check).
// Non-negotiable: never ask for Claude.ai credentials. The default is the user's own API key.
import { apiKeyProblem, type Settings, type SystemCheckItem } from '@orqivo/shared';
import { Button, Card, Chip, cn, Field, Input, toast } from '@orqivo/ui';
import {
  AlertTriangle,
  CheckCircle2,
  Cloud,
  ExternalLink,
  KeyRound,
  Loader2,
  RefreshCw,
  Terminal,
  XCircle,
} from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useConnectApiKey, useRunSystemCheck, useSaveSettings } from '@/client';
import { StepLayout } from './OnboardingPage';
import { isEmail } from './onboarding-logic';

const message = (err: unknown) => (err instanceof Error ? err.message : String(err));

/* ---------------- Step 1 · Account ---------------- */

export function AccountStep({ settings, onDone }: { settings: Settings; onDone: () => void }) {
  const save = useSaveSettings();
  const [email, setEmail] = useState(settings.account.email ?? '');
  const [error, setError] = useState<string | null>(null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!isEmail(email)) {
      setError('Enter an email like name@example.com.');
      return;
    }
    setError(null);
    save.mutate(
      { account: { email: email.trim() } },
      { onSuccess: onDone, onError: (err) => setError(message(err)) },
    );
  };

  return (
    <StepLayout
      step={1}
      title="Create your Orqivo account"
      intro={
        <>
          Your Orqivo account holds your plan and, later, your sync settings. It is separate from
          your Claude account: Orqivo never asks for your Claude.ai email or password.
        </>
      }
    >
      <form onSubmit={submit} className="flex max-w-md flex-col gap-3" noValidate>
        <Field
          label="Email for your Orqivo account"
          error={error}
          hint="Prototype: no email is sent. The app will send a sign-in link."
        >
          {(ids) => (
            <Input
              {...ids}
              type="email"
              autoComplete="email"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          )}
        </Field>
        <Button
          type="submit"
          variant="primary"
          size="lg"
          className="self-start"
          disabled={save.isPending}
        >
          Continue
        </Button>
      </form>
    </StepLayout>
  );
}

/* ---------------- Step 2 · Connect Claude ---------------- */

/** Mode C (drive the user's own Claude Code sign-in) stays off until the legal OK (O1). */
const MODE_C_DEV = import.meta.env.DEV && import.meta.env.VITE_ORQIVO_MODE_C === '1';

export function ConnectStep({
  settings,
  onBack,
  onDone,
}: {
  settings: Settings;
  onBack?: () => void;
  onDone: () => void;
}) {
  const connect = useConnectApiKey();
  const check = useRunSystemCheck();
  const [key, setKey] = useState('');
  const [error, setError] = useState<string | null>(null);
  const hint = settings.connection.apiKeyHint;

  // Coming back to this step with a key already connected: check again on arrival.
  const started = useRef(false);
  useEffect(() => {
    if (hint && !started.current) {
      started.current = true;
      check.mutate();
    }
  }, [hint, check]);

  const verify = (e: FormEvent) => {
    e.preventDefault();
    const problem = apiKeyProblem(key);
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    connect.mutate(key.trim(), {
      onSuccess: (conn) => {
        setKey('');
        started.current = true;
        toast.success('API key verified', { description: `${conn.apiKeyHint} is connected.` });
        check.mutate();
      },
      onError: (err) => setError(message(err)),
    });
  };

  const ready = !!hint && check.data?.ready === true && !check.isPending;

  return (
    <StepLayout
      step={2}
      title="Connect your Claude"
      intro={
        <>
          Orqivo runs your agents on <b className="text-ink">your own</b> Claude account. Anthropic
          bills you directly. Orqivo never proxies, stores or pays for model usage.
        </>
      }
      footer={
        <>
          {onBack ? (
            <Button variant="ghost" onClick={onBack}>
              Back
            </Button>
          ) : null}
          <span className="flex-1" />
          {!ready && hint && check.data && !check.isPending ? (
            <span className="text-xs text-ink-2">Fix the failed checks to continue.</span>
          ) : null}
          <Button variant="primary" size="lg" disabled={!ready} onClick={onDone}>
            Continue
          </Button>
        </>
      }
    >
      <div className="grid gap-3 md:grid-cols-2">
        <Card className="flex flex-col gap-3 border-accent/60">
          <div className="flex flex-wrap items-center gap-2">
            <KeyRound className="size-5 text-c1" aria-hidden />
            <h2 className="text-[14px] font-semibold">Use my Anthropic API key</h2>
            <Chip tone="accent">Recommended</Chip>
          </div>
          <p className="text-xs text-ink-2">
            Billed to your Anthropic Console account. Stored in your OS keychain, passed only to
            agent processes on this computer. Works for scheduled workflows.
          </p>
          {hint ? (
            <Chip tone="ok" dot className="self-start" data-testid="key-connected">
              Connected · {hint}
            </Chip>
          ) : null}
          <form onSubmit={verify} className="flex flex-col gap-2" noValidate>
            <Field label={hint ? 'Replace the key' : 'Anthropic API key'} error={error}>
              {(ids) => (
                <div className="flex gap-2">
                  <Input
                    {...ids}
                    type="password"
                    autoComplete="off"
                    spellCheck={false}
                    placeholder="sk-ant-…"
                    value={key}
                    onChange={(e) => {
                      setKey(e.target.value);
                      if (error) setError(null);
                    }}
                    className="font-mono"
                  />
                  <Button type="submit" variant="primary" disabled={connect.isPending}>
                    {connect.isPending ? 'Verifying…' : 'Verify'}
                  </Button>
                </div>
              )}
            </Field>
          </form>
          <a
            href="https://console.anthropic.com/settings/keys"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 self-start text-xs text-ink-2 underline hover:text-ink"
          >
            Get a key in the Anthropic Console
            <ExternalLink className="size-3" aria-hidden />
          </a>
        </Card>

        <Card
          className={cn('flex flex-col gap-3', !MODE_C_DEV && 'opacity-70')}
          aria-disabled={!MODE_C_DEV || undefined}
        >
          <div className="flex flex-wrap items-center gap-2">
            <Terminal className="size-5 text-ink-2" aria-hidden />
            <h2 className="text-[14px] font-semibold">Use my Claude Code sign-in</h2>
            <Chip tone="warn">Optional · after legal OK</Chip>
          </div>
          <p className="text-xs text-ink-2">
            Orqivo would drive the official Claude Code that you installed and signed into yourself.
            Orqivo never sees or stores that login. Not available yet.
          </p>
          <Button
            size="sm"
            className="self-start"
            disabled={!MODE_C_DEV}
            onClick={() =>
              toast.info('Dev preview', {
                description:
                  'Run claude in a terminal and sign in there. Orqivo never asks for it.',
              })
            }
          >
            <Terminal aria-hidden /> Open Claude Code login
          </Button>
        </Card>
      </div>

      <p className="flex items-center gap-2 text-xs text-ink-2">
        <Cloud className="size-4" aria-hidden />
        Amazon Bedrock, Google Vertex AI or Microsoft Foundry: later in Settings › Claude.
      </p>

      <SystemCheckPanel
        items={check.data?.items}
        pending={check.isPending}
        failed={check.isError}
        canRun={!!hint}
        onRun={() => check.mutate()}
      />
    </StepLayout>
  );
}

const STATE_ICON = {
  ok: <CheckCircle2 className="size-4 flex-none text-ok-ink" aria-hidden />,
  warn: <AlertTriangle className="size-4 flex-none text-warn-ink" aria-hidden />,
  fail: <XCircle className="size-4 flex-none text-bad-ink" aria-hidden />,
};
const STATE_LABEL = { ok: 'Passed', warn: 'Warning', fail: 'Failed' };

function SystemCheckPanel({
  items,
  pending,
  failed,
  canRun,
  onRun,
}: {
  items?: SystemCheckItem[];
  pending: boolean;
  failed: boolean;
  canRun: boolean;
  onRun: () => void;
}) {
  return (
    <Card className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <h2 className="flex-1 text-[14px] font-semibold">System check</h2>
        <Button variant="ghost" size="sm" disabled={!canRun || pending} onClick={onRun}>
          <RefreshCw aria-hidden /> Re-run
        </Button>
      </div>
      <div aria-live="polite" aria-busy={pending}>
        {pending ? (
          <p className="flex items-center gap-2 py-1 text-[13px] text-ink-2">
            <Loader2 className="size-4 animate-spin" aria-hidden />
            Checking the runtime, your connection and a 1-turn test prompt…
          </p>
        ) : failed ? (
          <p className="py-1 text-[13px] text-bad-ink">The check couldn’t run. Try Re-run.</p>
        ) : items ? (
          <ul aria-label="System check results" className="flex flex-col">
            {items.map((i) => (
              <li
                key={i.id}
                data-check={i.id}
                data-state={i.state}
                className="flex items-start gap-2 border-t border-line py-2 first:border-t-0"
              >
                {STATE_ICON[i.state]}
                <span className="sr-only">{STATE_LABEL[i.state]}:</span>
                <span className="flex min-w-0 flex-col gap-0.5 text-[13px]">
                  <b>{i.label}</b>
                  <span className="text-xs text-ink-2">{i.detail}</span>
                  {i.fix ? <span className="text-xs text-warn-ink">Fix: {i.fix}</span> : null}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="py-1 text-[13px] text-ink-2">Runs as soon as your key is verified.</p>
        )}
      </div>
    </Card>
  );
}
