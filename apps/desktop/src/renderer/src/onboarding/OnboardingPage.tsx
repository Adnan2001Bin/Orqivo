// First-run onboarding, template-first (wf-onboarding · Template-first). Four steps:
// account → connect Claude → pick a team → folder & permissions → first task in a session.
import { Button, Skeleton, Stepper } from '@orqivo/ui';
import { useNavigate } from '@tanstack/react-router';
import { ShieldCheck } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';
import { useSaveSettings, useSettings } from '@/client';
import { AccountStep, ConnectStep } from './AccountConnectSteps';
import { FolderStep } from './FolderStep';
import { GoalStep } from './GoalStep';
import { maxStep, STEPS, type GoalId, type StepId } from './onboarding-logic';

export interface OnboardingSearch {
  step?: StepId;
  goal?: GoalId;
  /** Workspace added on step 4. */
  ws?: string;
}

export function OnboardingPage({ search }: { search: OnboardingSearch }) {
  const settings = useSettings();
  const navigate = useNavigate();
  const save = useSaveSettings();
  const max = settings.data ? maxStep(settings.data, search.goal) : null;

  // Pin the step in the URL on arrival, so finishing a step (e.g. verifying the key) doesn't jump
  // ahead on its own: the user moves on with Continue.
  useEffect(() => {
    if (max !== null && search.step === undefined)
      void navigate({ to: '/onboarding', search: (s) => ({ ...s, step: max }), replace: true });
  }, [max, search.step, navigate]);

  if (!settings.data || max === null)
    return (
      <Frame>
        <Skeleton className="h-64" />
      </Frame>
    );

  // A URL can't skip ahead: land on the first unfinished step.
  const step = Math.min(search.step ?? max, max) as StepId;
  const go = (next: StepId, extra: Partial<OnboardingSearch> = {}) =>
    void navigate({ to: '/onboarding', search: (s) => ({ ...s, ...extra, step: next }) });
  const back = step > 1 ? () => go((step - 1) as StepId) : undefined;
  // After the connection works, people may skip the team and set things up themselves.
  const skip =
    step >= 3
      ? () =>
          save.mutate(
            { onboarding: { completedAt: new Date().toISOString() } },
            { onSuccess: () => void navigate({ to: '/' }) },
          )
      : undefined;

  return (
    <Frame step={step} onSkip={skip}>
      {step === 1 ? (
        <AccountStep settings={settings.data} onDone={() => go(2)} />
      ) : step === 2 ? (
        <ConnectStep settings={settings.data} onBack={back} onDone={() => go(3)} />
      ) : step === 3 ? (
        <GoalStep
          goal={search.goal}
          onPick={(goal) =>
            void navigate({ to: '/onboarding', search: (s) => ({ ...s, goal, step: 3 }) })
          }
          onBack={back}
          onDone={() => go(4)}
        />
      ) : (
        <FolderStep
          settings={settings.data}
          goal={search.goal!}
          workspaceId={search.ws}
          onWorkspace={(ws) =>
            void navigate({ to: '/onboarding', search: (s) => ({ ...s, ws, step: 4 }) })
          }
          onBack={back}
        />
      )}
    </Frame>
  );
}

function Frame({
  step,
  onSkip,
  children,
}: {
  step?: StepId;
  onSkip?: () => void;
  children: ReactNode;
}) {
  return (
    <main className="flex min-h-screen flex-col bg-bg text-ink">
      <header className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-line px-6 py-3">
        <div className="flex items-center gap-2">
          <span
            aria-hidden
            className="grid size-7 place-items-center rounded-in bg-accent font-display text-sm font-bold text-accent-fg"
          >
            O
          </span>
          <span className="font-display text-sm caps">Welcome to Orqivo</span>
        </div>
        {step ? (
          <nav aria-label="Setup steps" className="min-w-0 flex-1">
            <Stepper
              orientation="horizontal"
              current={step - 1}
              steps={STEPS.map((s) => ({ label: s.label }))}
            />
          </nav>
        ) : null}
        {onSkip ? (
          <Button variant="ghost" size="sm" onClick={onSkip}>
            Skip, I’ll set up myself
          </Button>
        ) : null}
      </header>
      <div className="flex min-h-0 flex-1 flex-col">{children}</div>
    </main>
  );
}

/** Main column + side panel; the panel stacks below on narrow windows. */
export function StepLayout({
  step,
  title,
  intro,
  children,
  aside,
  footer,
}: {
  step: StepId;
  title: string;
  intro?: ReactNode;
  children: ReactNode;
  aside?: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="grid min-h-0 flex-1 lg:grid-cols-[minmax(0,1fr)_340px]">
      <section
        aria-labelledby="step-title"
        className="flex min-w-0 flex-col gap-4 px-6 py-7 lg:px-10"
      >
        <p className="font-mono text-xs text-ink-2">
          STEP {step} OF {STEPS.length}
        </p>
        <h1 id="step-title" className="font-display text-xl caps">
          {title}
        </h1>
        {intro ? <div className="max-w-2xl text-[13.5px] text-ink-2">{intro}</div> : null}
        <div className="flex max-w-3xl flex-col gap-4">{children}</div>
        {footer ? (
          <div className="mt-auto flex max-w-3xl items-center gap-2 pt-4">{footer}</div>
        ) : null}
      </section>
      <aside className="flex min-w-0 flex-col gap-4 border-t border-line bg-surface px-5 py-6 lg:border-t-0 lg:border-l">
        {aside ?? <SafetyNotes />}
      </aside>
    </div>
  );
}

/** Side panel of steps 1–2: how Orqivo treats your Claude and your files. */
function SafetyNotes() {
  const notes = [
    ['Your own Claude', 'Agents run on your Anthropic account. Anthropic bills you directly.'],
    [
      'Your key stays here',
      'Kept in your OS keychain and passed only to agent processes on this computer.',
    ],
    [
      'Never your Claude.ai login',
      'Orqivo never asks for, stores or proxies your Claude.ai email, password or session.',
    ],
    ['Read-only first', 'New agents can only read. You decide what each one may change.'],
    ['Always in control', 'Approvals before risky actions, a full audit log and Stop all.'],
  ];
  return (
    <>
      <h2 className="flex items-center gap-2 font-display text-sm caps">
        <ShieldCheck className="size-4 text-c1" aria-hidden />
        How Orqivo keeps you safe
      </h2>
      <ul className="flex flex-col gap-3">
        {notes.map(([t, d]) => (
          <li key={t} className="flex flex-col gap-0.5">
            <b className="text-[13px]">{t}</b>
            <span className="text-xs text-ink-2">{d}</span>
          </li>
        ))}
      </ul>
    </>
  );
}
