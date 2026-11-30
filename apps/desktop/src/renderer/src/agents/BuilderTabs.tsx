// The builder's tab panels. Each edits part of the draft; the builder owns state and saving.
import type { AgentInput, MemoryScope, PermissionLevel } from '@orqivo/shared';
import {
  Button,
  Card,
  Chip,
  EmptyState,
  Field,
  FilterChip,
  Input,
  PermissionChip,
  Segmented,
  Select,
  Textarea,
  Toggle,
  cn,
} from '@orqivo/ui';
import { Link } from '@tanstack/react-router';
import { Ban, Brain, Plug, Plus, Workflow as WorkflowIcon, X } from 'lucide-react';
import { useId, useState, type ReactNode } from 'react';
import { useIntegrations, useSettings, useTemplates, useWorkflows, useWorkspaces } from '@/client';
import { AccessTree } from './AccessTree';
import { ASK_BEFORE_ITEMS, LEVELS, askLock, type DraftErrors } from './agent-logic';

type Patch = (p: Partial<AgentInput>) => void;

function Section({
  title,
  children,
  className,
}: {
  title: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Card className={cn('flex flex-col gap-3', className)}>
      <h2 className="font-display text-xs caps">{title}</h2>
      {children}
    </Card>
  );
}

/* ---------------- Profile ---------------- */

export function ProfileTab({
  draft,
  patch,
  errors,
}: {
  draft: AgentInput;
  patch: Patch;
  errors: DraftErrors;
}) {
  const workspaces = useWorkspaces();
  const templates = useTemplates();
  const [tagText, setTagText] = useState(draft.tags.join(', '));
  const template = templates.data?.find((t) => t.id === draft.templateId);
  const wsErrId = useId();
  return (
    <Section title="Profile">
      <div className="grid gap-3 md:grid-cols-2">
        <Field label="Name" error={errors.name}>
          {(ids) => (
            <Input
              {...ids}
              value={draft.name}
              maxLength={60}
              onChange={(e) => patch({ name: e.target.value })}
              placeholder="Release Notes Writer"
            />
          )}
        </Field>
        <Field label="Role" hint="One line: what it’s for." error={errors.role}>
          {(ids) => (
            <Input
              {...ids}
              value={draft.role}
              maxLength={120}
              onChange={(e) => patch({ role: e.target.value })}
              placeholder="Writes release notes from merged PRs"
            />
          )}
        </Field>
      </div>
      <fieldset
        className="flex flex-col gap-1.5"
        aria-describedby={errors.workspaceIds ? wsErrId : undefined}
      >
        <legend className="mb-1.5 text-xs font-semibold">Works in</legend>
        <div className="flex flex-wrap gap-1.5">
          {(workspaces.data ?? []).map((w) => {
            const on = draft.workspaceIds.includes(w.id);
            return (
              <FilterChip
                key={w.id}
                selected={on}
                onSelectedChange={(sel) =>
                  patch({
                    workspaceIds: sel
                      ? [...draft.workspaceIds, w.id]
                      : draft.workspaceIds.filter((x) => x !== w.id),
                  })
                }
              >
                {w.name}
              </FilterChip>
            );
          })}
        </div>
        {errors.workspaceIds ? (
          <p id={wsErrId} className="text-xs text-bad-ink">
            {errors.workspaceIds}
          </p>
        ) : (
          <p className="text-xs text-ink-2">It can only see folders its workspaces grant.</p>
        )}
      </fieldset>
      <Field label="Tags" hint="Comma-separated, used for search.">
        {(ids) => (
          <Input
            {...ids}
            value={tagText}
            onChange={(e) => {
              setTagText(e.target.value);
              patch({
                tags: e.target.value
                  .split(',')
                  .map((t) => t.trim())
                  .filter(Boolean),
              });
            }}
            placeholder="Docs, Git"
          />
        )}
      </Field>
      <p className="text-xs text-ink-2">
        {template ? `Installed from the template “${template.name}”.` : 'Built from scratch.'}
      </p>
    </Section>
  );
}

/* ---------------- Instructions ---------------- */

export function InstructionsTab({ draft, patch }: { draft: AgentInput; patch: Patch }) {
  const [mode, setMode] = useState<'write' | 'preview'>('write');
  return (
    <Section title="Instructions">
      <div className="flex items-center gap-2">
        <p className="min-w-0 flex-1 text-xs text-ink-2">
          How it should work, in plain words or Markdown. The workspace’s CLAUDE.md is added
          automatically.
        </p>
        <Segmented
          size="sm"
          aria-label="Instructions view"
          value={mode}
          onValueChange={setMode}
          options={[
            { value: 'write', label: 'Write' },
            { value: 'preview', label: 'Preview' },
          ]}
        />
      </div>
      {mode === 'write' ? (
        <label className="flex flex-col">
          <span className="sr-only">Instructions</span>
          <Textarea
            rows={14}
            value={draft.instructions}
            onChange={(e) => patch({ instructions: e.target.value })}
            placeholder={
              'You are a careful reviewer.\n\n- Explain the plan before editing\n- Keep changes small'
            }
            className="font-mono text-xs leading-relaxed"
          />
        </label>
      ) : (
        <div
          aria-label="Instructions preview"
          role="region"
          className="min-h-40 rounded-in border border-line bg-bg px-4 py-3 text-[13px] leading-relaxed"
        >
          {draft.instructions.trim() ? (
            <Markdown text={draft.instructions} />
          ) : (
            <p className="text-ink-2">Nothing yet.</p>
          )}
        </div>
      )}
    </Section>
  );
}

/** Just enough Markdown for instructions: headings, bullet lists, paragraphs, `code`. */
function Markdown({ text }: { text: string }) {
  const inline = (s: string) =>
    s.split(/(`[^`]+`)/).map((part, i) =>
      part.startsWith('`') && part.endsWith('`') ? (
        <code key={i} className="rounded bg-surface-2 px-1 font-mono text-xs">
          {part.slice(1, -1)}
        </code>
      ) : (
        part
      ),
    );
  const blocks = text.trim().split(/\n{2,}/);
  return (
    <div className="flex flex-col gap-2">
      {blocks.map((b, i) => {
        const lines = b.split('\n');
        const h = /^(#{1,3})\s+(.*)$/.exec(lines[0]!);
        if (h && lines.length === 1)
          return (
            <p key={i} className={cn('font-semibold', h[1]!.length === 1 && 'text-[15px]')}>
              {inline(h[2]!)}
            </p>
          );
        if (lines.every((l) => /^\s*[-*]\s+/.test(l)))
          return (
            <ul key={i} className="list-disc pl-5">
              {lines.map((l, j) => (
                <li key={j}>{inline(l.replace(/^\s*[-*]\s+/, ''))}</li>
              ))}
            </ul>
          );
        return (
          <p key={i} className="whitespace-pre-wrap">
            {inline(b)}
          </p>
        );
      })}
    </div>
  );
}

/* ---------------- Workspace & access ---------------- */

export function AccessTab({
  draft,
  workspaceId,
  onWorkspaceChange,
}: {
  draft: AgentInput;
  workspaceId: string | null;
  onWorkspaceChange: (id: string) => void;
}) {
  const workspaces = useWorkspaces();
  const mine = (workspaces.data ?? []).filter((w) => draft.workspaceIds.includes(w.id));
  return (
    <Section title="Folder access">
      {mine.length === 0 || !workspaceId ? (
        <p className="text-[13px] text-ink-2">
          Pick at least one workspace on the Profile tab, then set which folders it can use.
        </p>
      ) : (
        <>
          <Field label="Workspace">
            {(ids) => (
              <Select
                {...ids}
                value={workspaceId}
                onValueChange={onWorkspaceChange}
                options={mine.map((w) => ({ value: w.id, label: `${w.name} · ${w.rootPath}` }))}
              />
            )}
          </Field>
          <AccessTree workspaceId={workspaceId} level={draft.permissionLevel} />
        </>
      )}
    </Section>
  );
}

/* ---------------- Tools ---------------- */

export function ToolsTab({ draft, patch }: { draft: AgentInput; patch: Patch }) {
  const integrations = useIntegrations();
  return (
    <Section title="Tools">
      <p className="text-xs text-ink-2">
        Which tools it may use. Each call still goes through its permission level.
      </p>
      <ul aria-label="Tools" className="flex flex-col">
        {(integrations.data ?? []).map((i) => {
          const on = draft.integrationIds.includes(i.id);
          const ready = i.status === 'builtin' || i.status === 'connected';
          const risky = i.tools.filter((t) => t.risky).length;
          return (
            <li
              key={i.id}
              className="flex items-center gap-3 border-b border-line py-2.5 last:border-b-0"
            >
              <Plug className="size-4 flex-none text-ink-2" aria-hidden />
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="flex items-center gap-2 text-[13px] font-semibold">
                  {i.name}
                  {i.status === 'builtin' ? (
                    <Chip>Built-in</Chip>
                  ) : i.status === 'connected' ? (
                    <Chip tone="ok">Connected</Chip>
                  ) : (
                    <Chip tone="warn">{i.status === 'expired' ? 'Expired' : 'Not set up'}</Chip>
                  )}
                </span>
                <span className="truncate text-xs text-ink-2">
                  {i.tools.length} tool{i.tools.length === 1 ? '' : 's'}
                  {risky ? ` · ${risky} risky (always asks)` : ''} · {i.description}
                </span>
              </div>
              {!ready ? (
                <Link to="/integrations" className="text-xs text-ink-2 underline hover:text-ink">
                  Set up
                </Link>
              ) : null}
              <Toggle
                aria-label={`Use ${i.name}`}
                checked={on}
                disabled={!ready && !on}
                onCheckedChange={(v) =>
                  patch({
                    integrationIds: v
                      ? [...draft.integrationIds, i.id]
                      : draft.integrationIds.filter((x) => x !== i.id),
                  })
                }
              />
            </li>
          );
        })}
      </ul>
    </Section>
  );
}

/* ---------------- Permissions ---------------- */

export function PermissionsTab({ draft, patch }: { draft: AgentInput; patch: Patch }) {
  const settings = useSettings();
  const [cmd, setCmd] = useState('');
  const [cmdError, setCmdError] = useState<string | null>(null);
  const level = LEVELS.find((l) => l.value === draft.permissionLevel)!;
  const blocked = settings.data?.security.blockCommands ?? [];
  const readOnly = draft.permissionLevel === 'read_only';

  const addCommand = (e: React.FormEvent) => {
    e.preventDefault();
    const c = cmd.trim().replace(/\s+/g, ' ');
    if (!c) return;
    const hit = blocked.find((b) => c.toLowerCase().includes(b.toLowerCase()));
    if (hit) return setCmdError(`“${hit}” is always blocked and can’t be allowlisted.`);
    if (draft.allowCommands.includes(c)) return setCmdError('Already on the list.');
    patch({ allowCommands: [...draft.allowCommands, c] });
    setCmd('');
    setCmdError(null);
  };

  return (
    <div className="flex flex-col gap-3">
      <Section title="Permission level">
        <div role="radiogroup" aria-label="Permission level" className="grid gap-2 md:grid-cols-3">
          {LEVELS.map((l) => {
            const on = l.value === draft.permissionLevel;
            return (
              <button
                key={l.value}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => patch({ permissionLevel: l.value as PermissionLevel })}
                className={cn(
                  'flex cursor-pointer flex-col items-start gap-1.5 rounded-in border p-3 text-left transition-colors',
                  on ? 'border-accent bg-accent/8' : 'border-line hover:border-ink-2/50',
                )}
              >
                <PermissionChip level={l.value} />
                <span className="text-xs text-ink-2">{l.summary}</span>
              </button>
            );
          })}
        </div>
        <dl
          aria-label={`What ${level.label} means`}
          className="grid gap-x-4 gap-y-1.5 text-xs sm:grid-cols-[110px_1fr]"
        >
          <dt className="font-semibold text-ok-ink">Can</dt>
          <dd>{level.can}</dd>
          <dt className="font-semibold text-warn-ink">Asks you first</dt>
          <dd>{level.asks}</dd>
          <dt className="font-semibold text-bad-ink">Never</dt>
          <dd>{level.denied}</dd>
        </dl>
      </Section>

      <Section title="Always ask before">
        <ul className="flex flex-col">
          {ASK_BEFORE_ITEMS.map((item) => {
            const lock = askLock(draft.permissionLevel, item.key);
            return (
              <li
                key={item.key}
                className="flex items-center gap-3 border-b border-line py-2 last:border-b-0"
              >
                <span className="flex min-w-0 flex-1 flex-col text-[13px]">
                  {item.label}
                  {lock ? (
                    <span className="text-xs text-ink-2">
                      {lock === 'denied'
                        ? `Never allowed at ${level.label}`
                        : `Always asked at ${level.label}`}
                    </span>
                  ) : null}
                </span>
                <Toggle
                  aria-label={item.label}
                  checked={lock ? lock === 'required' : draft.askBefore[item.key]}
                  disabled={!!lock}
                  onCheckedChange={(v) =>
                    patch({ askBefore: { ...draft.askBefore, [item.key]: v } })
                  }
                />
              </li>
            );
          })}
        </ul>
      </Section>

      <Section title="Command allowlist">
        <p className="text-xs text-ink-2">
          {readOnly
            ? 'Read-only agents never run commands that change things, so the allowlist is not used.'
            : 'These run without asking. Everything else follows the rules above.'}
        </p>
        <ul aria-label="Allowed commands" className="flex flex-wrap gap-1.5">
          {draft.allowCommands.map((c) => (
            <li key={c}>
              <Chip className="pr-1 font-mono">
                {c}
                <button
                  type="button"
                  aria-label={`Remove ${c}`}
                  onClick={() =>
                    patch({ allowCommands: draft.allowCommands.filter((x) => x !== c) })
                  }
                  className="grid size-4 cursor-pointer place-items-center rounded-full hover:bg-ink-2/15"
                >
                  <X className="size-3" aria-hidden />
                </button>
              </Chip>
            </li>
          ))}
          {draft.allowCommands.length === 0 ? (
            <li className="text-xs text-ink-2">No commands yet.</li>
          ) : null}
        </ul>
        <form onSubmit={addCommand} className="flex items-start gap-2">
          <Field label="Add a command" error={cmdError} className="min-w-0 flex-1">
            {(ids) => (
              <Input
                {...ids}
                value={cmd}
                onChange={(e) => {
                  setCmd(e.target.value);
                  setCmdError(null);
                }}
                placeholder="npm test"
                className="font-mono"
                disabled={readOnly}
              />
            )}
          </Field>
          <Button
            type="submit"
            variant="secondary"
            className="mt-[22px]"
            disabled={readOnly || !cmd.trim()}
          >
            <Plus aria-hidden />
            Add
          </Button>
        </form>
        {blocked.length ? (
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-ink-2">
            <Ban className="size-3.5" aria-hidden />
            Always blocked:
            {blocked.map((b) => (
              <Chip key={b} tone="bad" className="font-mono">
                {b}
              </Chip>
            ))}
          </div>
        ) : null}
      </Section>
    </div>
  );
}

/* ---------------- Memory ---------------- */

const MEMORY_ITEMS: ReadonlyArray<{ scope: MemoryScope; label: string; hint: string }> = [
  { scope: 'global', label: 'Global memory', hint: 'Facts about you that every agent may use.' },
  {
    scope: 'workspace',
    label: 'Workspace memory',
    hint: 'Notes about the projects it works in.',
  },
  { scope: 'agent', label: 'Its own memory', hint: 'What it learned on earlier tasks. Always on.' },
];

export function MemoryTab({ draft, patch }: { draft: AgentInput; patch: Patch }) {
  return (
    <Section title="Memory it can read">
      <ul className="flex flex-col">
        {MEMORY_ITEMS.map((m) => {
          const always = m.scope === 'agent';
          return (
            <li
              key={m.scope}
              className="flex items-center gap-3 border-b border-line py-2.5 last:border-b-0"
            >
              <Brain className="size-4 flex-none text-ink-2" aria-hidden />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-[13px] font-semibold">{m.label}</span>
                <span className="text-xs text-ink-2">{m.hint}</span>
              </span>
              <Toggle
                aria-label={m.label}
                checked={always || draft.memoryScopes.includes(m.scope)}
                disabled={always}
                onCheckedChange={(v) =>
                  patch({
                    memoryScopes: v
                      ? [...new Set([...draft.memoryScopes, m.scope])]
                      : draft.memoryScopes.filter((s) => s !== m.scope),
                  })
                }
              />
            </li>
          );
        })}
      </ul>
      <p className="text-xs text-ink-2">
        See and edit what’s saved on the{' '}
        <Link to="/memory" className="underline hover:text-ink">
          Memory
        </Link>{' '}
        page.
      </p>
    </Section>
  );
}

/* ---------------- Triggers ---------------- */

export function TriggersTab({
  agentId,
  onNewTask,
}: {
  agentId: string | null;
  onNewTask: () => void;
}) {
  const workflows = useWorkflows();
  const used = agentId
    ? (workflows.data ?? []).filter((w) =>
        w.nodes.some((n) => n.type === 'agent' && n.agentId === agentId),
      )
    : [];
  return (
    <Section title="Triggers">
      <p className="text-xs text-ink-2">
        Agents run when you give them a task, or as a step in a workflow (manual or scheduled).
      </p>
      {!agentId ? (
        <p className="text-[13px] text-ink-2">Save the agent first, then add it to a workflow.</p>
      ) : used.length === 0 ? (
        <EmptyState
          icon={<WorkflowIcon aria-hidden />}
          title="Not in any workflow yet"
          description="Add it as an Agent step to run it on a schedule or after other steps."
          actions={
            <>
              <Button variant="secondary" asChild>
                <Link to="/workflows">Open workflows</Link>
              </Button>
              <Button variant="primary" onClick={onNewTask}>
                New task
              </Button>
            </>
          }
        />
      ) : (
        <ul aria-label="Workflows using this agent" className="flex flex-col">
          {used.map((w) => (
            <li
              key={w.id}
              className="flex items-center gap-3 border-b border-line py-2.5 last:border-b-0"
            >
              <WorkflowIcon className="size-4 flex-none text-ink-2" aria-hidden />
              <Link
                to="/workflows/$workflowId"
                params={{ workflowId: w.id }}
                className="min-w-0 flex-1 truncate text-[13px] font-semibold hover:underline"
              >
                {w.name}
              </Link>
              <Chip>{w.trigger.type === 'schedule' ? w.trigger.label : 'Manual'}</Chip>
              {w.enabled ? <Chip tone="ok">On</Chip> : <Chip>Off</Chip>}
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}
