// Step 3 · What should your agents help with? Six goal cards + the team preview panel.
import type { Integration, PermissionLevel, Template } from '@orqivo/shared';
import { Avatar, Button, Chip, cn, PermissionChip, Skeleton } from '@orqivo/ui';
import {
  BarChart3,
  CalendarClock,
  Code2,
  FolderOpen,
  PenLine,
  Play,
  Search,
  User,
  Users,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { useIntegrations, useSettings, useTemplates } from '@/client';
import { StepLayout } from './OnboardingPage';
import { GOALS, teamFor, type GoalId } from './onboarding-logic';

const GOAL_ICON: Record<GoalId, ReactNode> = {
  development: <Code2 aria-hidden />,
  marketing: <PenLine aria-hidden />,
  research: <Search aria-hidden />,
  business: <BarChart3 aria-hidden />,
  files: <FolderOpen aria-hidden />,
  personal: <User aria-hidden />,
};

export function GoalStep({
  goal,
  onPick,
  onBack,
  onDone,
}: {
  goal: GoalId | undefined;
  onPick: (goal: GoalId) => void;
  onBack?: () => void;
  onDone: () => void;
}) {
  const templates = useTemplates();
  const team = goal && templates.data ? teamFor(templates.data, goal) : null;

  return (
    <StepLayout
      step={3}
      title="What should your agents help with?"
      intro="Pick one. We’ll install a ready-made team you can change later."
      aside={<TeamPreview goal={goal} team={team} loading={templates.isPending} />}
      footer={
        <>
          {onBack ? (
            <Button variant="ghost" onClick={onBack}>
              Back
            </Button>
          ) : null}
          <span className="flex-1" />
          <Button variant="primary" size="lg" disabled={!team} onClick={onDone}>
            Continue
          </Button>
        </>
      }
    >
      <fieldset>
        <legend className="sr-only">Goal</legend>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {GOALS.map((g) => (
            <label
              key={g.id}
              className={cn(
                'flex cursor-pointer flex-col gap-1.5 rounded-card border bg-surface p-4 transition-colors',
                'has-focus-visible:ring-2 has-focus-visible:ring-accent',
                goal === g.id
                  ? 'border-accent bg-accent/8 glow-accent'
                  : 'border-line hover:border-ink-2/50',
              )}
            >
              <input
                type="radio"
                name="goal"
                value={g.id}
                checked={goal === g.id}
                onChange={() => onPick(g.id)}
                className="sr-only"
              />
              <span className="text-c1 [&_svg]:size-6">{GOAL_ICON[g.id]}</span>
              <span className="text-[14px] font-semibold">{g.title}</span>
              <span className="text-xs text-ink-2">{g.blurb}</span>
            </label>
          ))}
        </div>
      </fieldset>
    </StepLayout>
  );
}

/** Right panel: the team that a goal installs, before anything is installed. */
export function TeamPreview({
  goal,
  team,
  loading,
}: {
  goal: GoalId | undefined;
  team: Template | null;
  loading: boolean;
}) {
  const integrations = useIntegrations();
  const settings = useSettings();
  const start: PermissionLevel = settings.data?.security.defaultPermission ?? 'read_only';

  if (loading) return <Skeleton className="h-64" />;
  if (!goal || !team)
    return (
      <div className="flex flex-col items-center gap-2 py-10 text-center text-ink-2">
        <Users className="size-6" aria-hidden />
        <p className="text-[13px]">Pick a goal to see the team you’d get.</p>
      </div>
    );

  const m = team.manifest;
  const tool = (id: string) => integrations.data?.find((i: Integration) => i.id === id)?.name ?? id;

  return (
    <section aria-label="Team preview" className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 className="font-display text-base caps">{team.name}</h2>
        <p className="text-xs text-ink-2">
          {m.agents.length} agents · {m.workflows.length} workflows
          {m.requiredIntegrationIds.length
            ? ` · needs ${m.requiredIntegrationIds.map(tool).join(' + ')}`
            : ''}
        </p>
      </div>

      <ul aria-label="Agents in this team" className="flex flex-col gap-2">
        {m.agents.map((a) => (
          <li key={a.key} className="flex items-center gap-2">
            <Avatar name={a.name} size="sm" />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-[13px] font-semibold">{a.name}</span>
              <span className="truncate text-xs text-ink-2">{a.role}</span>
            </span>
            <PermissionChip level={start} />
          </li>
        ))}
      </ul>
      <p className="text-xs text-teal-ink">
        Every agent starts Read-only. You choose what each one may do in the next step.
      </p>

      {m.workflows.length ? (
        <div className="flex flex-col gap-1.5">
          <h3 className="text-xs font-semibold">Workflows</h3>
          <ul className="flex flex-col gap-1">
            {m.workflows.map((w) => (
              <li key={w.name} className="flex items-center gap-2 text-xs">
                {w.trigger === 'schedule' ? (
                  <CalendarClock className="size-3.5 text-ink-2" aria-hidden />
                ) : (
                  <Play className="size-3.5 text-ink-2" aria-hidden />
                )}
                <span className="flex-1">{w.name}</span>
                <span className="text-ink-2">
                  {w.trigger === 'schedule' ? 'Scheduled' : 'Manual'}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {m.requiredIntegrationIds.length ? (
        <div className="flex flex-col gap-1.5">
          <h3 className="text-xs font-semibold">Tools it uses</h3>
          <div className="flex flex-wrap gap-1.5">
            {m.requiredIntegrationIds.map((id) => (
              <Chip key={id}>{tool(id)}</Chip>
            ))}
          </div>
        </div>
      ) : null}

      <div className="flex flex-col gap-1">
        <h3 className="text-xs font-semibold">What it may do once you allow it</h3>
        <p className="text-xs text-ink-2">{m.permissionsSummary}</p>
      </div>
    </section>
  );
}
