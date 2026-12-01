import type { AgentInput, TaskEvent } from '@orqivo/shared';
import { Button, Card, Chip, Input, toast } from '@orqivo/ui';
import { Check, FlaskConical, Send, X } from 'lucide-react';
import { useState } from 'react';
import { useEventStream, useTestAgent } from '@/client';

interface Turn {
  testId: string;
  prompt: string;
}

/**
 * Builder test panel: try the agent as it is configured right now (unsaved changes included) in a
 * read-only sandbox. Nothing is saved, no task is created; edits and commands are always blocked.
 */
export function TestPanel({
  draft,
  workspaceId,
}: {
  draft: AgentInput;
  workspaceId: string | null;
}) {
  const test = useTestAgent();
  const [prompt, setPrompt] = useState('');
  const [turns, setTurns] = useState<Turn[]>([]);
  // events can arrive before the call returns its id: keep every test event, show ours
  const [events, setEvents] = useState<Record<string, TaskEvent[]>>({});

  useEventStream((e) => {
    if (e.type !== 'task.event' || !e.event.taskId.startsWith('test-')) return;
    const ev = e.event;
    setEvents((all) => ({ ...all, [ev.taskId]: [...(all[ev.taskId] ?? []), ev] }));
  });

  const last = turns.at(-1);
  const lastEvents = last ? (events[last.testId] ?? []) : [];
  const running =
    test.isPending ||
    (!!last && !lastEvents.some((e) => e.type === 'status' && e.status === 'completed'));

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    const text = prompt.trim();
    if (!text || !workspaceId || running) return;
    test.mutate(
      { agent: draft, workspaceId, prompt: text },
      {
        onSuccess: ({ testId }) => {
          setTurns((t) => [...t, { testId, prompt: text }]);
          setPrompt('');
        },
        onError: (err) => toast.error('Test run failed to start', { description: String(err) }),
      },
    );
  };

  return (
    <Card className="flex min-h-[420px] flex-col gap-3 lg:sticky lg:top-0">
      <div className="flex items-center gap-2">
        <FlaskConical className="size-4 text-c1" aria-hidden />
        <h2 className="min-w-0 flex-1 truncate font-display text-xs caps">Test this agent</h2>
        <Chip tone="teal">sandbox</Chip>
      </div>
      <p className="text-xs text-ink-2">
        Read-only: uses your unsaved changes, saves nothing, and blocks edits, commands and sends.
      </p>

      <ol
        aria-label="Test run"
        aria-live="polite"
        className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto"
      >
        {turns.map((t) => (
          <TurnView key={t.testId} prompt={t.prompt} events={events[t.testId] ?? []} />
        ))}
      </ol>

      <form onSubmit={send} className="flex items-center gap-2">
        <label className="min-w-0 flex-1">
          <span className="sr-only">Test prompt</span>
          <Input
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={workspaceId ? 'Try a prompt…' : 'Pick a workspace first'}
            disabled={!workspaceId}
          />
        </label>
        <Button
          type="submit"
          variant="primary"
          size="md"
          disabled={!prompt.trim() || !workspaceId || running}
        >
          <Send aria-hidden />
          {running ? 'Running…' : 'Run'}
        </Button>
      </form>
    </Card>
  );
}

function TurnView({ prompt, events }: { prompt: string; events: TaskEvent[] }) {
  const tools = new Map<string, { summary: string; ok?: boolean; result?: string }>();
  let text = '';
  let done = false;
  for (const e of events) {
    if (e.type === 'tool.use') tools.set(e.toolUseId, { summary: `${e.tool} · ${e.summary}` });
    else if (e.type === 'tool.result') {
      const t = tools.get(e.toolUseId);
      if (t) Object.assign(t, { ok: e.ok, result: e.summary });
    } else if (e.type === 'message.delta') text += e.text;
    else if (e.type === 'status' && e.status === 'completed') done = true;
  }
  return (
    <li className="flex flex-col gap-2">
      <p className="self-end rounded-in bg-accent/12 px-3 py-2 text-[13px]">{prompt}</p>
      {[...tools.values()].map((t, i) => (
        <div
          key={i}
          className="flex flex-col gap-0.5 rounded-in border border-line bg-surface-2 px-2.5 py-1.5 text-xs"
        >
          <p className="flex items-center gap-2">
            <span className="min-w-0 flex-1 truncate font-mono">{t.summary}</span>
            {t.ok === undefined ? (
              <span className="text-ink-2">…</span>
            ) : t.ok ? (
              <Check className="size-3.5 text-ok-ink" aria-label="done" />
            ) : (
              <X className="size-3.5 text-bad-ink" aria-hidden />
            )}
          </p>
          {t.ok === false ? <p className="text-bad-ink">{t.result}</p> : null}
        </div>
      ))}
      {text ? <p className="text-[13px] leading-relaxed">{text}</p> : null}
      {!done ? <p className="text-xs text-ink-2">Working…</p> : null}
    </li>
  );
}
