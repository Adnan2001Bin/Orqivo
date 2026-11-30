// The builder's test panel: a read-only sandbox run on (possibly unsaved) agent settings. It streams
// normal task events under a throwaway id; nothing is stored, no task or approval is created, and
// anything that would change something is blocked, whatever the agent's permission level.
import type { AgentTestInput, PermissionLevel, TaskEvent, Workspace } from '@orqivo/shared';
import type { Backend } from './backend';
import { wait, type ScenarioGen } from './engine';

type EventBody = TaskEvent extends infer E
  ? E extends TaskEvent
    ? Omit<E, 'taskId' | 'seq' | 'at'>
    : never
  : never;

const WRITE_WORDS =
  /\b(fix|edit|change|write|delete|remove|rename|move|run|install|create|update|refactor|commit|push|send|post|email)\b/i;

/** What the same action would do in a real run, by level (docs/ARCHITECTURE.html §7). */
export function realRunNote(level: PermissionLevel): string {
  if (level === 'read_only') return 'As Read-only, a real run would be denied this too.';
  if (level === 'assisted') return 'As Assisted, a real run would ask you first.';
  return 'As Autonomous, a real run would do it if it is allowlisted, and ask otherwise.';
}

export function* testRun(
  b: Backend,
  testId: string,
  input: AgentTestInput,
  ws: Workspace,
): ScenarioGen {
  let seq = 0;
  const send = (e: EventBody) =>
    b.emit({
      type: 'task.event',
      event: { ...e, taskId: testId, seq: ++seq, at: b.now() } as TaskEvent,
    });
  const { agent, prompt } = input;
  const readable = ws.folders.filter((f) => f.access !== 'none').map((f) => f.path);
  let toolN = 0;
  const tool = function* (
    name: string,
    summary: string,
    result: { ok: boolean; summary: string; output: string },
  ): ScenarioGen {
    const toolUseId = `${testId}-tu${++toolN}`;
    send({ type: 'tool.use', toolUseId, tool: name, summary, input: {} });
    yield* wait(450);
    send({ type: 'tool.result', toolUseId, ...result });
  };

  send({ type: 'status', status: 'running' });
  send({ type: 'message.user', text: prompt });
  yield* wait(300);

  yield* tool('Glob', `List ${readable.length ? readable.join(', ') : 'the workspace'}`, {
    ok: true,
    summary: `${ws.fileCount.toLocaleString('en-US')} files`,
    output: readable.join('\n'),
  });
  const first = readable[0] ?? '.';
  yield* tool('Read', `Read ${first}/README.md`, {
    ok: true,
    summary: '1 file',
    output: '(sandbox preview)',
  });

  const wantsChange = WRITE_WORDS.test(prompt);
  if (wantsChange) {
    yield* tool('Edit', `Edit a file in ${first}`, {
      ok: false,
      summary: 'Blocked: test runs are read-only',
      output: realRunNote(agent.permissionLevel),
    });
  }

  const name = agent.name.trim() || 'This agent';
  const role = agent.role.trim() ? ` (${agent.role.trim()})` : '';
  const rule = agent.instructions
    .trim()
    .split(/\n|(?<=\.)\s/)[0]
    ?.trim();
  const reply =
    `${name}${role} here. I looked at ${ws.name} (${readable.length} folder${readable.length === 1 ? '' : 's'} I can read). ` +
    (rule ? `Following my instructions: “${rule}” ` : '') +
    (wantsChange
      ? `I would need to change files for that, which a test run can't do. ${realRunNote(agent.permissionLevel)}`
      : 'This is a sandbox preview: in a real task I would read the relevant files and answer in full.');
  const words = reply.split(/(\s+)/);
  for (let i = 0; i < words.length; i += 6) {
    send({ type: 'message.delta', text: words.slice(i, i + 6).join('') });
    yield* wait(70);
  }
  send({
    type: 'usage',
    usage: { inputTokens: 3200, outputTokens: 180, costUsdEstimate: 0.01 },
  });
  send({ type: 'result', summary: wantsChange ? 'Sandbox: change blocked' : 'Sandbox run done' });
  send({ type: 'status', status: 'completed' });
}
