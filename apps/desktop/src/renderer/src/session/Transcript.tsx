import type { Approval, FileChange } from '@orqivo/shared';
import { Avatar, Button, Chip, Textarea, cn, toast } from '@orqivo/ui';
import {
  AlertTriangle,
  Check,
  ChevronRight,
  CircleHelp,
  FileDiff,
  FileText,
  Loader2,
  ShieldAlert,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { useAnswerQuestion, useApproval, useDecideApproval } from '@/client';
import { Markdown } from '@/shell/Markdown';
import type { TranscriptItem } from './session-logic';

/* ---------------- diff ---------------- */

export function DiffView({ diff, label }: { diff: string; label: string }) {
  return (
    <pre
      aria-label={label}
      className="max-h-72 overflow-auto rounded-in border border-line bg-bg py-1.5 font-mono text-[11.5px] leading-relaxed"
    >
      {diff.split('\n').map((l, i) => (
        <div
          key={i}
          className={cn(
            'whitespace-pre px-3',
            // text stays ink (AA on the tint); the +/− prefix and tint carry the meaning
            l.startsWith('+') && 'bg-ok/12 text-ink',
            l.startsWith('-') && 'bg-bad/12 text-ink',
          )}
        >
          {l || ' '}
        </div>
      ))}
    </pre>
  );
}

const changeTone = { added: 'ok', modified: 'info', deleted: 'bad' } as const;

export function FileStat({ f }: { f: Pick<FileChange, 'change' | 'additions' | 'deletions'> }) {
  return (
    <span className="flex flex-none items-center gap-1.5 font-mono text-[11px]">
      <Chip tone={changeTone[f.change]} className="h-[18px] px-1.5 text-[10px]">
        {f.change}
      </Chip>
      <span className="text-ok-ink">+{f.additions}</span>
      <span className="text-bad-ink">−{f.deletions}</span>
    </span>
  );
}

/* ---------------- items ---------------- */

export function TranscriptView({
  items,
  taskId,
  agentName,
  working,
}: {
  items: TranscriptItem[];
  taskId: string;
  agentName: string;
  working: boolean;
}) {
  return (
    <ol aria-label="Conversation" className="flex flex-col gap-3">
      {items.map((it, i) => {
        const firstAgentText =
          it.kind === 'text' && items.slice(0, i).every((x) => x.kind !== 'text');
        return (
          <li key={it.key} data-kind={it.kind}>
            {it.kind === 'user' ? (
              <p className="ml-auto max-w-[85%] whitespace-pre-wrap rounded-in bg-accent/12 px-3.5 py-2.5 text-[13.5px]">
                {it.text}
              </p>
            ) : it.kind === 'text' ? (
              <div className="flex flex-col gap-1.5">
                {firstAgentText ? (
                  <span className="flex items-center gap-2 text-xs font-semibold">
                    <Avatar name={agentName} size="sm" />
                    {agentName}
                  </span>
                ) : null}
                <p className="whitespace-pre-wrap text-[13.5px] leading-relaxed">{it.text}</p>
              </div>
            ) : it.kind === 'tool' ? (
              <ToolCall item={it} />
            ) : it.kind === 'question' ? (
              <QuestionCard item={it} taskId={taskId} />
            ) : it.kind === 'approval' ? (
              <ApprovalCard approvalId={it.approvalId} />
            ) : it.kind === 'files' ? (
              <p className="flex flex-wrap items-center gap-2 text-xs text-ink-2">
                <FileDiff className="size-3.5" aria-hidden />
                Changed {it.files.map((f) => f.path).join(', ')}
              </p>
            ) : it.kind === 'result' ? (
              <section
                aria-label="Report"
                className="rounded-card border border-line bg-surface px-4 py-3 text-[13px] leading-relaxed"
              >
                <h3 className="mb-2 flex items-center gap-2 font-display text-xs caps">
                  <FileText className="size-4 text-c1" aria-hidden />
                  Report
                </h3>
                <Markdown text={it.summary} />
              </section>
            ) : it.kind === 'error' ? (
              <p role="alert" className="flex items-center gap-2 text-[13px] text-bad-ink">
                <AlertTriangle className="size-4" aria-hidden />
                {it.message}
              </p>
            ) : (
              <p className="text-center text-xs text-ink-2">
                — {it.status === 'cancelled' ? 'Stopped by you' : 'The run failed'} —
              </p>
            )}
          </li>
        );
      })}
      {working ? (
        <li className="flex items-center gap-2 text-xs text-ink-2">
          <Loader2 className="size-3.5 animate-spin" aria-hidden />
          {agentName} is working…
        </li>
      ) : null}
    </ol>
  );
}

function ToolCall({ item }: { item: Extract<TranscriptItem, { kind: 'tool' }> }) {
  const state = item.result === null ? 'running' : item.result.ok ? 'ok' : 'failed';
  return (
    <details className="group rounded-in border border-line bg-surface-2 text-xs">
      <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-1.5 [&::-webkit-details-marker]:hidden">
        <ChevronRight
          className="size-3.5 flex-none text-ink-2 transition-transform group-open:rotate-90"
          aria-hidden
        />
        <span className="font-mono font-semibold">{item.tool}</span>
        <span className="min-w-0 flex-1 truncate font-mono text-ink-2">{item.summary}</span>
        {state === 'running' ? (
          <Loader2 className="size-3.5 animate-spin text-ink-2" aria-label="running" />
        ) : state === 'ok' ? (
          <span className="flex items-center gap-1 text-ink">
            {item.result!.summary}
            <Check className="size-3.5 text-ok-ink" aria-hidden />
          </span>
        ) : (
          <span className="flex items-center gap-1 text-ink">
            {item.result!.summary}
            <X className="size-3.5 text-bad-ink" aria-label="failed" />
          </span>
        )}
      </summary>
      <div className="flex flex-col gap-1.5 border-t border-line px-3 py-2">
        <span className="text-[10.5px] font-semibold text-ink-2">Input</span>
        <pre className="overflow-x-auto whitespace-pre-wrap font-mono text-[11px]">
          {JSON.stringify(item.input, null, 2)}
        </pre>
        {item.result ? (
          <>
            <span className="text-[10.5px] font-semibold text-ink-2">Output</span>
            <pre className="max-h-48 overflow-auto whitespace-pre-wrap font-mono text-[11px]">
              {item.result.output}
            </pre>
          </>
        ) : null}
      </div>
    </details>
  );
}

export function QuestionCard({
  item,
  taskId,
}: {
  item: Extract<TranscriptItem, { kind: 'question' }>;
  taskId: string;
}) {
  const answer = useAnswerQuestion();
  const [other, setOther] = useState<string | null>(null);
  const send = (text: string) =>
    answer.mutate(
      { taskId, questionId: item.questionId, answer: text },
      { onError: (err) => toast.error('Answer not sent', { description: String(err) }) },
    );
  const answered = item.answer !== null || answer.isSuccess;

  return (
    <section
      aria-label="Agent question"
      className={cn(
        'flex flex-col gap-2 rounded-card border px-4 py-3',
        answered ? 'border-line bg-surface' : 'border-accent/60 bg-accent/6',
      )}
    >
      <p className="flex items-start gap-2 text-[13px] font-semibold">
        <CircleHelp className="mt-0.5 size-4 flex-none text-c1" aria-hidden />
        {item.text}
      </p>
      {answered ? (
        <p className="text-xs text-ink-2">
          You answered:{' '}
          <span className="font-semibold text-ink">{item.answer ?? answer.variables?.answer}</span>
        </p>
      ) : (
        <>
          <div role="group" aria-label="Options" className="flex flex-col gap-1.5">
            {item.options.map((o, i) => (
              <button
                key={o}
                type="button"
                disabled={answer.isPending}
                onClick={() => send(o)}
                className="flex cursor-pointer items-center gap-3 rounded-in border border-line bg-surface px-3 py-2 text-left text-[13px] hover:border-accent disabled:opacity-60"
              >
                <span className="font-mono text-xs text-ink-2">{i + 1}</span>
                <span className="flex-1 font-semibold">{o}</span>
                {i === 0 ? <Chip tone="accent">Recommended</Chip> : null}
              </button>
            ))}
          </div>
          {other === null ? (
            <Button
              variant="secondary"
              size="sm"
              className="self-start"
              onClick={() => setOther('')}
            >
              Something else…
            </Button>
          ) : (
            <form
              className="flex items-end gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (other.trim()) send(other.trim());
              }}
            >
              <label className="flex min-w-0 flex-1 flex-col gap-1 text-xs font-semibold">
                Your answer
                <Textarea
                  rows={2}
                  value={other}
                  autoFocus
                  onChange={(e) => setOther(e.target.value)}
                  className="min-h-14 font-normal"
                />
              </label>
              <Button type="submit" variant="primary" size="sm" disabled={!other.trim()}>
                Send answer
              </Button>
            </form>
          )}
        </>
      )}
    </section>
  );
}

const DECIDED: Record<Exclude<Approval['status'], 'pending'>, string> = {
  approved: 'Approved',
  denied: 'Denied',
  expired: 'Expired (auto-denied)',
};

export function ApprovalCard({ approvalId }: { approvalId: string }) {
  const approval = useApproval(approvalId);
  const decide = useDecideApproval();
  const [denying, setDenying] = useState(false);
  const [note, setNote] = useState('');
  const a = approval.data;
  if (!a) return null;

  const send = (decision: 'approve' | 'deny' | 'always_allow') =>
    decide.mutate(
      {
        id: a.id,
        decision: {
          decision,
          ...(decision === 'deny' && note.trim() ? { note: note.trim() } : {}),
        },
      },
      { onError: (err) => toast.error('Decision not saved', { description: String(err) }) },
    );

  if (a.status !== 'pending')
    return (
      <p className="flex flex-wrap items-center gap-2 text-xs text-ink-2">
        <ShieldAlert className="size-3.5" aria-hidden />
        <span className="font-semibold text-ink">{a.title}</span>·{' '}
        <span className={a.status === 'approved' ? 'text-ok-ink' : 'text-bad-ink'}>
          {DECIDED[a.status]}
        </span>
        {a.note ? <span>· “{a.note}”</span> : null}
      </p>
    );

  return (
    <section
      aria-label={`Approval: ${a.title}`}
      className="flex flex-col gap-2.5 rounded-card border border-warn/60 bg-warn/6 px-4 py-3"
    >
      <div className="flex flex-wrap items-center gap-2">
        <ShieldAlert className="size-4 text-warn-ink" aria-hidden />
        <h3 className="min-w-0 flex-1 text-[13px] font-semibold">{a.title}</h3>
        <Chip tone="warn">{a.policyReason}</Chip>
        <Chip tone={a.risk === 'high' ? 'bad' : a.risk === 'medium' ? 'warn' : 'neutral'}>
          {a.risk} risk
        </Chip>
      </div>
      <p className="text-[13px] text-ink-2">{a.reason}</p>
      {a.command ? (
        <pre className="rounded-in border border-line bg-bg px-3 py-2 font-mono text-xs">
          $ {a.command}
        </pre>
      ) : null}
      {a.files.map((f) => (
        <div key={f.path} className="flex flex-col gap-1">
          <span className="flex items-center gap-2 font-mono text-xs">
            <span className="min-w-0 flex-1 truncate">{f.path}</span>
            <FileStat f={f} />
          </span>
          {f.diff ? <DiffView diff={f.diff} label={`Diff of ${f.path}`} /> : null}
        </div>
      ))}
      {denying ? (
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
              rows={2}
              value={note}
              autoFocus
              onChange={(e) => setNote(e.target.value)}
              placeholder="Don’t touch checkout this week; suggest a patch instead"
              className="min-h-14 font-normal"
            />
          </label>
          <div className="flex gap-2">
            <Button type="submit" variant="danger" size="sm" disabled={decide.isPending}>
              Deny with note
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setDenying(false)}>
              Back
            </Button>
          </div>
        </form>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="ok"
            size="sm"
            onClick={() => send('approve')}
            disabled={decide.isPending}
          >
            <Check aria-hidden />
            Approve
          </Button>
          <Button
            variant="danger"
            size="sm"
            onClick={() => setDenying(true)}
            disabled={decide.isPending}
          >
            <X aria-hidden />
            Deny
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => send('always_allow')}
            disabled={decide.isPending}
          >
            Always allow
          </Button>
          <span className="flex-1" />
          <span className="text-xs text-ink-2">also in Inbox</span>
        </div>
      )}
    </section>
  );
}
