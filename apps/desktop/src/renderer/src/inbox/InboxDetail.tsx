// Inbox detail pane: what & why, policy chips, preview (diff tabs, command, message), decisions
// with A / D / S / R, and the auto-deny countdown. Also questions, failures and reports.
import { ruleLabel, rulePatternFor, type Approval } from '@orqivo/shared';
import {
  Avatar,
  Button,
  Card,
  Chip,
  Kbd,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
  toast,
} from '@orqivo/ui';
import { Link, useNavigate } from '@tanstack/react-router';
import { Check, ExternalLink, RotateCcw, ShieldCheck, Timer, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
import {
  useBackendNow,
  useDecideApproval,
  useRetryTask,
  useRules,
  useSettings,
  useTask,
  useTaskEvents,
} from '@/client';
import { Markdown } from '@/shell/Markdown';
import { timeAgo } from '@/shell/NotificationCenter';
import { buildTranscript, openQuestion } from '@/session/session-logic';
import { DiffView, FileStat, QuestionCard } from '@/session/Transcript';
import { TaskStatusChip } from '@/tasks/parts';
import { fmtCountdown, type InboxItem } from './inbox-logic';

/** What the page's keyboard handler can trigger in the pane. */
export interface DetailActions {
  approve(): void;
  deny(): void;
  always(): void;
}

interface Names {
  agentName: (id: string | null) => string | null;
  workspaceName: (id: string | null) => string | null;
}

export const riskTone = { high: 'bad', medium: 'warn', low: 'neutral' } as const;

const DECIDED_LABEL: Record<Approval['status'], string> = {
  pending: 'Pending',
  approved: 'Approved',
  denied: 'Denied',
  expired: 'Expired: auto-denied',
};

function Header({
  item,
  names,
  chip,
  now,
}: {
  item: InboxItem;
  names: Names;
  chip?: ReactNode;
  now: number;
}) {
  const agent = names.agentName(item.agentId);
  const meta = [
    names.workspaceName(item.workspaceId),
    item.taskId ? `task ${item.taskId}` : null,
    timeAgo(item.at, now),
  ].filter(Boolean);
  return (
    <div className="flex items-start gap-3">
      {agent ? <Avatar name={agent} /> : null}
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <h2 className="text-base font-semibold leading-snug">
          {agent && item.kind === 'approval' ? `${agent}: ${item.title}` : item.title}
        </h2>
        <p className="text-xs text-ink-2">{meta.join(' · ')}</p>
      </div>
      {chip}
    </div>
  );
}

function OpenButton({ href, label = 'Open session' }: { href: string | null; label?: string }) {
  if (!href) return null;
  return (
    <Button variant="ghost" asChild>
      <Link to={href}>
        <ExternalLink aria-hidden />
        {label}
        <Kbd>R</Kbd>
      </Link>
    </Button>
  );
}

/* ---------------- approval ---------------- */

export function ApprovalDetail({
  approval: a,
  item,
  names,
  actionsRef,
  onDecided,
}: {
  approval: Approval;
  item: InboxItem;
  names: Names;
  actionsRef: RefObject<DetailActions | null>;
  onDecided: () => void;
}) {
  const decide = useDecideApproval();
  const settings = useSettings();
  const rules = useRules();
  const now = useBackendNow(1000);
  const [denying, setDenying] = useState(false);
  const [note, setNote] = useState('');
  const noteRef = useRef<HTMLTextAreaElement>(null);
  const pending = a.status === 'pending';
  const pattern = rulePatternFor(a);
  const rule = rules.data?.find((r) => r.sourceApprovalId === a.id);

  const send = (decision: 'approve' | 'deny' | 'always_allow') => {
    if (!pending || decide.isPending) return;
    decide.mutate(
      {
        id: a.id,
        decision: {
          decision,
          ...(decision === 'deny' && note.trim() ? { note: note.trim() } : {}),
        },
      },
      {
        onSuccess: () => {
          toast.success(
            decision === 'deny'
              ? 'Denied'
              : decision === 'always_allow'
                ? 'Approved and rule saved'
                : 'Approved',
            {
              description: decision === 'always_allow' ? ruleLabel(a.kind, pattern) : a.title,
            },
          );
          onDecided();
        },
        onError: (err) => toast.error('Decision not saved', { description: String(err) }),
      },
    );
  };

  useEffect(() => {
    actionsRef.current = pending
      ? {
          approve: () => send('approve'),
          deny: () => {
            setDenying(true);
            setTimeout(() => noteRef.current?.focus(), 0);
          },
          always: () => send('always_allow'),
        }
      : null;
    return () => {
      actionsRef.current = null;
    };
  });

  const remaining = Date.parse(a.expiresAt) - now;
  const timeoutH = settings.data?.security.approvalTimeoutHours;

  return (
    <div className="flex flex-col gap-4">
      <Header
        item={item}
        names={names}
        now={now}
        chip={
          <Chip tone={pending ? riskTone[a.risk] : a.status === 'approved' ? 'ok' : 'bad'}>
            {pending ? `${a.risk} risk` : DECIDED_LABEL[a.status]}
          </Chip>
        }
      />

      <Card className="flex flex-col gap-2">
        <h3 className="font-display text-sm caps">Why</h3>
        <p className="text-[13px] text-ink-2">“{a.reason}”</p>
        <div className="flex flex-wrap gap-1.5" aria-label="Policy">
          <Chip tone="warn">Policy: {a.policyReason}</Chip>
          <Chip>{a.kind === 'external' ? 'External send' : `Kind: ${a.kind}`}</Chip>
        </div>
      </Card>

      <Preview approval={a} />

      {pending ? (
        denying ? (
          <form
            className="flex flex-col gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              send('deny');
            }}
          >
            <label className="flex flex-col gap-1 text-xs font-semibold">
              Tell the agent why (optional)
              <Textarea
                ref={noteRef}
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setDenying(false);
                }}
                placeholder="Don’t touch checkout this week; suggest a patch instead"
                className="min-h-14 font-normal"
              />
            </label>
            <div className="flex gap-2">
              <Button type="submit" variant="danger" disabled={decide.isPending}>
                Deny with note
              </Button>
              <Button variant="ghost" onClick={() => setDenying(false)}>
                Back
              </Button>
            </div>
          </form>
        ) : (
          <div role="group" aria-label="Decision" className="flex flex-wrap items-center gap-2">
            <Button
              variant="ok"
              size="lg"
              onClick={() => send('approve')}
              disabled={decide.isPending}
            >
              <Check aria-hidden />
              Approve
              <Kbd>A</Kbd>
            </Button>
            <Button
              variant="danger"
              size="lg"
              onClick={() => actionsRef.current?.deny()}
              disabled={decide.isPending}
            >
              <X aria-hidden />
              Deny…
              <Kbd>D</Kbd>
            </Button>
            <Button size="lg" onClick={() => send('always_allow')} disabled={decide.isPending}>
              <ShieldCheck aria-hidden />
              {ruleLabel(a.kind, pattern)}
              <Kbd>S</Kbd>
            </Button>
            <span className="flex-1" />
            <OpenButton href={item.href} />
          </div>
        )
      ) : (
        <div className="flex flex-col gap-2">
          <p role="status" className="text-[13px]">
            <span className={a.status === 'approved' ? 'text-ok-ink' : 'text-bad-ink'}>
              {DECIDED_LABEL[a.status]}
            </span>{' '}
            {a.decidedBy === 'timeout'
              ? 'after the timeout with no answer'
              : a.decidedBy === 'policy'
                ? 'by policy'
                : 'by you'}
            {a.decidedAt ? ` · ${timeAgo(a.decidedAt, now)}` : ''}
            {a.note ? <span className="text-ink-2"> · “{a.note}”</span> : null}
          </p>
          {rule ? (
            <p className="flex flex-wrap items-center gap-2 text-[13px]">
              <ShieldCheck className="size-4 text-ok-ink" aria-hidden />
              Rule saved:{' '}
              <span className="font-semibold">{ruleLabel(rule.kind, rule.pattern)}</span>
              <Link
                to="/settings/security"
                className="text-accent-ink underline-offset-2 hover:underline"
              >
                Settings › Security
              </Link>
            </p>
          ) : null}
          <div>
            <OpenButton href={item.href} />
          </div>
        </div>
      )}

      {pending ? (
        <p className="flex items-center gap-1.5 text-xs text-ink-2">
          <Timer className="size-3.5" aria-hidden />
          <span>
            Auto-denies in{' '}
            <span className="font-mono font-semibold text-ink" data-testid="countdown">
              {fmtCountdown(remaining)}
            </span>{' '}
            if unanswered
            {timeoutH ? ` (timeout ${timeoutH}h, Settings › Security)` : ''}. Denials are sent back
            to the agent with your note.
          </span>
        </p>
      ) : null}
    </div>
  );
}

function Preview({ approval: a }: { approval: Approval }) {
  // the pane is keyed by approval id, so this resets when another approval opens
  const [tab, setTab] = useState(a.files[0]?.path ?? '');

  let body: ReactNode;
  if (a.command) {
    body = (
      <pre className="rounded-in border border-line bg-bg px-3 py-2 font-mono text-xs">
        $ {a.command}
      </pre>
    );
  } else if (a.files.length) {
    body = (
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList aria-label="Files">
          {a.files.map((f) => (
            <TabsTrigger key={f.path} value={f.path} className="font-mono normal-case">
              {f.path.split('/').pop()}
            </TabsTrigger>
          ))}
        </TabsList>
        {a.files.map((f) => (
          <TabsContent key={f.path} value={f.path} className="flex flex-col gap-2 pt-2">
            <span className="flex items-center gap-2 font-mono text-xs">
              <span className="min-w-0 flex-1 truncate">{f.path}</span>
              <FileStat f={f} />
            </span>
            {f.diff ? (
              <DiffView diff={f.diff} label={`Diff of ${f.path}`} />
            ) : (
              <p className="text-xs text-ink-2">No line preview for this change.</p>
            )}
          </TabsContent>
        ))}
      </Tabs>
    );
  } else if (a.kind === 'external') {
    body = (
      <blockquote
        aria-label="Message preview"
        className="rounded-in border border-line bg-bg px-3 py-2 text-[13px]"
      >
        {a.reason}
      </blockquote>
    );
  } else {
    body = <p className="text-xs text-ink-2">Nothing to preview.</p>;
  }
  return (
    <Card className="flex flex-col gap-2">
      <h3 className="font-display text-sm caps">Preview</h3>
      {body}
    </Card>
  );
}

/* ---------------- question / failure / report / other ---------------- */

export function NotificationDetail({ item, names }: { item: InboxItem; names: Names }) {
  const now = useBackendNow(15_000);
  const task = useTask(item.taskId);
  const events = useTaskEvents(item.kind === 'question' ? item.taskId : null);
  const retry = useRetryTask();
  const navigate = useNavigate();
  const question = useMemo(
    () => (item.open && events.data ? openQuestion(buildTranscript(events.data)) : null),
    [item.open, events.data],
  );
  const t = task.data;

  const chip =
    item.kind === 'question' ? (
      <Chip tone="accent">Question</Chip>
    ) : item.kind === 'failure' ? (
      <Chip tone="bad">Failure</Chip>
    ) : item.kind === 'report' ? (
      <Chip>Report</Chip>
    ) : null;

  return (
    <div className="flex flex-col gap-4">
      <Header item={item} names={names} chip={chip} now={now} />
      {t ? (
        <p className="flex items-center gap-2 text-xs text-ink-2">
          <TaskStatusChip status={t.status} /> {t.title}
        </p>
      ) : null}

      {item.kind === 'question' ? (
        question && item.taskId ? (
          <QuestionCard item={question} taskId={item.taskId} />
        ) : (
          <Card className="flex flex-col gap-1">
            <p className="text-[13px]">{item.body}</p>
            <p className="text-xs text-ink-2">
              {item.open ? 'Loading the question…' : 'Answered. The agent isn’t waiting anymore.'}
            </p>
          </Card>
        )
      ) : item.kind === 'failure' ? (
        <Card className="flex flex-col gap-2">
          <h3 className="font-display text-sm caps">What went wrong</h3>
          <p className="text-[13px] text-bad-ink">{t?.error ?? item.body}</p>
        </Card>
      ) : item.kind === 'report' && t?.result ? (
        <Card aria-label="Report">
          <Markdown text={t.result} />
        </Card>
      ) : (
        <Card>
          <p className="text-[13px] text-ink-2">{item.body}</p>
        </Card>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {item.kind === 'failure' && t && t.status === 'failed' ? (
          <Button
            variant="primary"
            disabled={retry.isPending}
            onClick={() =>
              retry.mutate(t.id, {
                onSuccess: (n) => void navigate({ to: '/tasks/$taskId', params: { taskId: n.id } }),
                onError: (err) => toast.error('Retry failed', { description: String(err) }),
              })
            }
          >
            <RotateCcw aria-hidden />
            Retry
          </Button>
        ) : null}
        <OpenButton
          href={item.href}
          label={
            item.taskId
              ? 'Open session'
              : item.href?.startsWith('/workflows')
                ? 'Open workflow'
                : 'Open'
          }
        />
      </div>
    </div>
  );
}
