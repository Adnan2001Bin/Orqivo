// Scripted timelines on the virtual clock. Each scenario creates its task(s) and drives them with
// normalized events; UI commands (answer, approve, deny, cancel) steer it. Spec: C03 S1–S7.
import type { Approval, Task, Workflow, WorkflowNode } from '@orqivo/shared';
import { levels, type Backend } from './backend';
import { nextId } from './db';
import {
  awaitAnswer,
  awaitDecision,
  wait,
  type DecisionResult,
  type Effect,
  type ScenarioGen,
} from './engine';

type Gen<T = void> = Generator<Effect, T, unknown>;

export interface ScenarioInfo {
  id: string;
  name: string;
  description: string;
}

export const SCENARIOS: ScenarioInfo[] = [
  {
    id: 's1',
    name: 'S1 · Analyze furniture project',
    description: 'Stream → tools → question → approval → file changes → report',
  },
  {
    id: 's2',
    name: 'S2 · Fix flaky test',
    description: 'Tester finds and fixes a flaky test (edit allowed by a saved rule)',
  },
  {
    id: 's3',
    name: 'S3 · File Organizer blocked',
    description: 'Write to a read-only folder is denied by policy; task fails',
  },
  {
    id: 's4',
    name: 'S4 · Reviewer asks to run npm test',
    description: 'Read-only agent requests a command approval',
  },
  {
    id: 's5',
    name: 'S5 · Blog pipeline run',
    description: 'Workflow nodes progress; the approval node waits for you',
  },
  {
    id: 's6',
    name: 'S6 · Schedule fires at 09:00',
    description: 'Weekly SEO audit waits for 09:00, then runs',
  },
  { id: 's7', name: 'S7 · Integration token expires', description: 'GitHub needs reconnecting' },
];

export const S1_PROMPT =
  'Analyze my furniture e-commerce project and identify the five most important improvements.';

/* ---------------- building blocks ---------------- */

function* stream(b: Backend, taskId: string, text: string): Gen {
  // a new message right after another one starts a new paragraph (they'd run together otherwise)
  if (b.db.events[taskId]?.at(-1)?.type === 'message.delta') text = `\n\n${text}`;
  const words = text.split(/(\s+)/);
  for (let i = 0; i < words.length; i += 6) {
    b.event(taskId, { type: 'message.delta', text: words.slice(i, i + 6).join('') });
    yield* wait(90);
  }
}

function* tool(
  b: Backend,
  taskId: string,
  name: string,
  summary: string,
  input: Record<string, unknown>,
  result: { ok: boolean; summary: string; output: string },
  ms = 700,
): Gen<string> {
  const toolUseId = nextId(b.db, 'tool', 'tu-');
  b.event(taskId, { type: 'tool.use', toolUseId, tool: name, summary, input });
  yield* wait(ms);
  b.event(taskId, { type: 'tool.result', toolUseId, ...result });
  return toolUseId;
}

function begin(b: Backend, t: Task, step: string): void {
  b.event(t.id, { type: 'message.user', text: t.prompt });
  b.setStatus(t.id, 'running');
  b.setStep(t.id, step);
}

/** Move a scripted plan to step `n` (1-based): earlier items done, step n in progress. */
function step(b: Backend, taskId: string, plan: readonly string[], n: number, label: string): void {
  b.setStep(taskId, `${label} · ${n}/${plan.length}`);
  b.event(taskId, {
    type: 'plan',
    items: plan.map((text, i) => ({
      text,
      status: i + 1 < n ? 'done' : i + 1 === n ? 'in_progress' : 'pending',
    })),
  });
}

function planDone(b: Backend, taskId: string, plan: readonly string[]): void {
  b.event(taskId, { type: 'plan', items: plan.map((text) => ({ text, status: 'done' })) });
}

const S1_PLAN = [
  'Map the project structure',
  'Read the checkout flow',
  'Ask what to focus on',
  'Unify the price calculation',
  'Apply the changes',
  'Run the tests',
  'Write the report',
] as const;

function usage(b: Backend, taskId: string, input: number): void {
  const output = Math.round(input * 0.07);
  b.event(taskId, {
    type: 'usage',
    usage: {
      inputTokens: input,
      outputTokens: output,
      costUsdEstimate: Math.round((input * 3 + output * 15) / 10_000) / 100,
    },
  });
}

function finish(b: Backend, taskId: string, summary: string): void {
  b.event(taskId, { type: 'result', summary });
  b.setStep(taskId, 'Done');
  b.setStatus(taskId, 'completed');
}

const approved = (r: DecisionResult) => r.decision === 'approve' || r.decision === 'always_allow';

/** A saved “always allow” rule covering this edit? */
function ruleAllows(b: Backend, agentId: string, workspaceId: string, path: string): boolean {
  return b.db.rules.some(
    (r) =>
      r.kind === 'edit' &&
      (r.agentId === null || r.agentId === agentId) &&
      (r.workspaceId === null || r.workspaceId === workspaceId) &&
      (r.pattern === '**' || path.startsWith(r.pattern.replace(/\*\*$/, ''))),
  );
}

/* ---------------- S1 · analyze furniture project ---------------- */

const S1_FILES = [
  {
    path: 'src/checkout/Checkout.tsx',
    change: 'modified' as const,
    additions: 24,
    deletions: 9,
    diff: '-  const total = items.reduce((s, i) => s + i.price * i.qty, 0)\n-  const withTax = Math.round(total * 1.2)\n+  const { total, withTax } = sumLineItems(items, { taxRate })\n   return <Summary total={withTax} />',
  },
  {
    path: 'src/lib/price.ts',
    change: 'modified' as const,
    additions: 6,
    deletions: 2,
    diff: '+export function sumLineItems(items: LineItem[], { taxRate }: { taxRate: number }) {\n+  const total = items.reduce((s, i) => s + i.priceCents * i.qty, 0)\n+  return { total, withTax: Math.round(total * (1 + taxRate)) }\n+}',
  },
  { path: 'src/lib/price.test.ts', change: 'added' as const, additions: 40, deletions: 0 },
];

const S1_REPORT = `## Five most important improvements

1. **Unify price calculation.** Checkout rounds totals in three places differently; one tested helper fixes mismatched totals.
2. **Add tests for the cart reducer.** 0% coverage on the code that handles money.
3. **Lazy-load product images.** The catalog page loads 4.2 MB up front.
4. **Validate the checkout API input.** \`/api/orders\` trusts the client's prices.
5. **Cache category queries.** The same MongoDB query runs on every page view.`;

export function startS1(b: Backend): Task {
  const t = b.newTask({
    agentId: 'dev-assistant',
    workspaceId: 'ecommerce',
    prompt: S1_PROMPT,
    title: 'Analyze furniture e-commerce project',
    priority: 3,
  });
  b.startTask(t.id, () => s1(b, t), 's1');
  return t;
}

function* s1(b: Backend, t: Task): ScenarioGen {
  begin(b, t, 'Reading the project · 1/7');
  step(b, t.id, S1_PLAN, 1, 'Reading the project');
  yield* stream(b, t.id, 'I’ll start by mapping the project structure and the checkout flow.');
  yield* tool(
    b,
    t.id,
    'Glob',
    'List src/**/*.{ts,tsx}',
    { pattern: 'src/**/*.{ts,tsx}' },
    {
      ok: true,
      summary: '212 files',
      output: 'src/checkout/Checkout.tsx\nsrc/lib/price.ts\nsrc/store/cart.ts\n…',
    },
  );
  yield* tool(
    b,
    t.id,
    'Read',
    'Read package.json',
    { path: 'package.json' },
    {
      ok: true,
      summary: '64 lines',
      output: '"next": "15.0.3", "express": "4.21.1", "mongodb": "6.10.0"',
    },
  );
  step(b, t.id, S1_PLAN, 2, 'Reading checkout');
  yield* tool(
    b,
    t.id,
    'Read',
    'Read src/checkout/Checkout.tsx',
    { path: 'src/checkout/Checkout.tsx' },
    { ok: true, summary: '184 lines', output: 'export function Checkout() { … }' },
  );
  yield* tool(
    b,
    t.id,
    'Grep',
    'Search “Math.round” in src',
    { pattern: 'Math.round', path: 'src' },
    {
      ok: true,
      summary: '3 matches',
      output: 'Checkout.tsx:41\nCartSummary.tsx:18\napi/orders.ts:77',
    },
  );
  usage(b, t.id, 52_000);
  step(b, t.id, S1_PLAN, 3, 'Question');
  const q = b.ask(t.id, 'Should I focus on the checkout flow first, or review the whole store?', [
    'Checkout first',
    'Whole store',
  ]);
  const answer = yield* awaitAnswer(q);
  b.event(t.id, { type: 'question.answer', questionId: q, answer });
  b.setStatus(t.id, 'running');
  yield* stream(
    b,
    t.id,
    `Got it: ${answer.toLowerCase()}. Checkout recalculates totals in three places with different rounding, so I’d like to move that into one tested helper.`,
  );
  step(b, t.id, S1_PLAN, 4, 'Editing Checkout.tsx');
  const a = b.requestApproval({
    taskId: t.id,
    workspaceId: t.workspaceId,
    agentId: t.agentId,
    kind: 'edit',
    title: 'Edit 2 files in /src and add a test',
    reason:
      'Checkout recalculates totals in 3 places with different rounding. I’m moving it into one tested helper (improvement #1 in the report).',
    policyReason: 'Assisted → edits need approval',
    risk: 'medium',
    files: S1_FILES,
  });
  const d = yield* awaitDecision(a.id);
  b.setStatus(t.id, 'running');
  if (approved(d)) {
    step(b, t.id, S1_PLAN, 5, 'Applying changes');
    for (const f of S1_FILES) {
      b.event(t.id, {
        type: 'file.changed',
        path: f.path,
        change: f.change,
        additions: f.additions,
        deletions: f.deletions,
        diff: f.diff,
      });
      yield* wait(400);
    }
    step(b, t.id, S1_PLAN, 6, 'Running tests');
    b.addAudit({
      agentId: t.agentId,
      taskId: t.id,
      action: 'Bash: npm test',
      decision: 'allowed',
      by: 'allowlist',
    });
    yield* tool(
      b,
      t.id,
      'Bash',
      'npm test',
      { command: 'npm test' },
      {
        ok: true,
        summary: '45 passed',
        output: 'Test Files  12 passed (12)\n     Tests  45 passed (45)',
      },
      1500,
    );
    yield* stream(
      b,
      t.id,
      'The helper is in place and all 45 tests pass, including 3 new ones for the rounding.',
    );
  } else {
    const note = d.note ? ` You said: “${d.note}”.` : '';
    yield* stream(
      b,
      t.id,
      `Understood, I won’t change any files.${note} I’ll include the fix as a suggested patch in the report instead.`,
    );
  }
  step(b, t.id, S1_PLAN, 7, 'Writing the report');
  yield* stream(b, t.id, 'Here is the report with the five improvements, most important first.');
  usage(b, t.id, 38_000);
  b.suggestMemory(t.id, 'Backend uses Node.js + Express + MongoDB; frontend uses Redux Toolkit.');
  planDone(b, t.id, S1_PLAN);
  finish(
    b,
    t.id,
    approved(d)
      ? `${S1_REPORT}\n\nImprovement 1 is already applied (3 files changed, tests pass).`
      : `${S1_REPORT}\n\nNo files were changed (edit denied).`,
  );
}

/* ---------------- S2 · fix flaky test ---------------- */

export function startS2(b: Backend): Task {
  const t = b.newTask({
    agentId: 'tester',
    workspaceId: 'saas',
    prompt: 'The cart test fails about 1 in 5 runs. Find out why and fix it.',
    title: 'Fix flaky cart test',
  });
  b.startTask(t.id, () => s2(b, t), 's2');
  return t;
}

function* s2(b: Backend, t: Task): ScenarioGen {
  begin(b, t, 'Reproducing · 1/4');
  yield* tool(
    b,
    t.id,
    'Bash',
    'pnpm vitest --run tests/cart.test.ts',
    { command: 'pnpm vitest --run tests/cart.test.ts' },
    {
      ok: false,
      summary: '1 failed',
      output: '✗ cart › applies coupon after async price fetch (timeout 5000ms)',
    },
    1200,
  );
  b.addAudit({
    agentId: t.agentId,
    taskId: t.id,
    action: 'Bash: pnpm vitest --run',
    decision: 'allowed',
    by: 'allowlist',
  });
  yield* tool(
    b,
    t.id,
    'Read',
    'Read tests/cart.test.ts',
    { path: 'tests/cart.test.ts' },
    { ok: true, summary: '96 lines', output: 'await new Promise((r) => setTimeout(r, 100))' },
  );
  yield* stream(
    b,
    t.id,
    'The test waits a fixed 100 ms for the price fetch. On a slow run the fetch takes longer. I’ll await the fetch instead of sleeping.',
  );
  b.setStep(t.id, 'Fixing the test · 2/4');
  const path = 'tests/cart.test.ts';
  if (ruleAllows(b, t.agentId, t.workspaceId, path)) {
    b.addAudit({
      agentId: t.agentId,
      taskId: t.id,
      action: `Edit ${path}`,
      decision: 'allowed',
      by: 'rule',
    });
  } else {
    const a = b.requestApproval({
      taskId: t.id,
      workspaceId: t.workspaceId,
      agentId: t.agentId,
      kind: 'edit',
      title: `Edit ${path}`,
      reason: 'Replace the fixed sleep with an awaited fetch.',
      policyReason: 'Assisted → edits need approval',
      risk: 'low',
      files: [{ path, change: 'modified', additions: 3, deletions: 2 }],
    });
    const d = yield* awaitDecision(a.id);
    b.setStatus(t.id, 'running');
    if (!approved(d)) {
      yield* stream(
        b,
        t.id,
        'OK, I left the test unchanged. The fix is to await `fetchPrices()` instead of sleeping 100 ms.',
      );
      finish(b, t.id, 'Cause found (fixed 100 ms sleep). No change made.');
      return;
    }
  }
  b.event(t.id, { type: 'file.changed', path, change: 'modified', additions: 3, deletions: 2 });
  b.setStep(t.id, 'Running 3 times · 3/4');
  for (let i = 1; i <= 3; i++) {
    yield* tool(
      b,
      t.id,
      'Bash',
      `pnpm vitest --run (run ${i}/3)`,
      { command: 'pnpm vitest --run' },
      { ok: true, summary: '18 passed', output: 'Tests  18 passed (18)' },
      900,
    );
  }
  usage(b, t.id, 24_000);
  finish(
    b,
    t.id,
    'Fixed the flaky cart test: it now awaits the price fetch instead of sleeping 100 ms. 3 runs in a row pass.',
  );
}

/* ---------------- S3 · File Organizer blocked by policy ---------------- */

export function startS3(b: Backend): Task {
  const t = b.newTask({
    agentId: 'file-organizer',
    workspaceId: 'personal',
    prompt: 'Sort my Downloads folder into monthly folders.',
    title: 'Sort Downloads folder',
    trigger: 'schedule',
    triggerLabel: 'Daily 18:00',
  });
  b.startTask(t.id, () => s3(b, t), 's3');
  return t;
}

function* s3(b: Backend, t: Task): ScenarioGen {
  begin(b, t, 'Listing Downloads · 1/2');
  yield* tool(
    b,
    t.id,
    'Glob',
    'List Downloads/*',
    { pattern: 'Downloads/*' },
    { ok: true, summary: '31 files', output: 'invoice-0412.pdf\nphoto-2026-11-03.jpg\n…' },
  );
  yield* stream(b, t.id, 'I’ll move the 31 files into Downloads/2026-11 and Downloads/2026-10.');
  b.setStep(t.id, 'Moving files · 2/2');
  const toolUseId = nextId(b.db, 'tool', 'tu-');
  b.event(t.id, {
    type: 'tool.use',
    toolUseId,
    tool: 'Write',
    summary: 'Move 31 files into Downloads/2026-11',
    input: { path: 'Downloads/2026-11' },
  });
  yield* wait(500);
  if (b.folderAccess(t.workspaceId, 'Downloads') !== 'write') {
    b.event(t.id, {
      type: 'tool.result',
      toolUseId,
      ok: false,
      summary: 'Blocked by policy',
      output: 'Downloads is read-only for this agent.',
    });
    b.addAudit({
      agentId: t.agentId,
      taskId: t.id,
      action: 'Write Downloads/2026-11',
      decision: 'denied',
      by: 'policy',
    });
    b.setStep(t.id, 'Permission denied: ~/Downloads');
    b.failTask(
      t.id,
      'Permission denied: Downloads is read-only for File Organizer (workspace “Personal”).',
      'policy_denied',
    );
    return;
  }
  b.event(t.id, {
    type: 'tool.result',
    toolUseId,
    ok: true,
    summary: '31 files moved',
    output: 'Downloads/2026-11: 22 files\nDownloads/2026-10: 9 files',
  });
  b.addAudit({
    agentId: t.agentId,
    taskId: t.id,
    action: 'Write Downloads/2026-11',
    decision: 'allowed',
    by: 'policy',
  });
  b.event(t.id, {
    type: 'file.changed',
    path: 'Downloads/2026-11',
    change: 'added',
    additions: 22,
    deletions: 0,
  });
  b.event(t.id, {
    type: 'file.changed',
    path: 'Downloads/2026-10',
    change: 'added',
    additions: 9,
    deletions: 0,
  });
  finish(b, t.id, 'Sorted 31 files into Downloads/2026-11 (22) and Downloads/2026-10 (9).');
}

/* ---------------- S4 · Code Reviewer asks to run npm test ---------------- */

export function startS4(b: Backend): Task {
  const t = b.newTask({
    agentId: 'code-reviewer',
    workspaceId: 'ecommerce',
    prompt: 'Review PR #91 (cart discounts) and check the tests pass.',
    title: 'Review PR #91',
  });
  b.startTask(t.id, () => s4(b, t), 's4');
  return t;
}

function* s4(b: Backend, t: Task): ScenarioGen {
  begin(b, t, 'Reading the PR · 1/3');
  yield* tool(
    b,
    t.id,
    'github.read_pull_request',
    'Read PR #91',
    { pr: 91 },
    { ok: true, summary: '+86 −14 in 4 files', output: 'feat(cart): stackable discounts' },
  );
  yield* stream(
    b,
    t.id,
    'The diff looks reasonable. Before I approve, I’d like to run the test suite.',
  );
  b.setStep(t.id, 'Wants to run npm test · 2/3');
  const a = b.requestApproval({
    taskId: t.id,
    workspaceId: t.workspaceId,
    agentId: t.agentId,
    kind: 'command',
    title: 'Run: npm test',
    reason: 'Confirm PR #91 passes the existing suite before approving it.',
    policyReason: 'Read-only → commands need approval',
    risk: 'low',
    command: 'npm test',
  });
  const d = yield* awaitDecision(a.id);
  b.setStatus(t.id, 'running');
  b.setStep(t.id, 'Writing the review · 3/3');
  if (approved(d)) {
    yield* tool(
      b,
      t.id,
      'Bash',
      'npm test',
      { command: 'npm test' },
      { ok: true, summary: '45 passed', output: 'Tests  45 passed (45)' },
      1500,
    );
    finish(
      b,
      t.id,
      'PR #91: approve. Tests pass (45/45). One nit: name the discount helper `applyDiscounts`.',
    );
  } else {
    yield* stream(b, t.id, 'OK, I’ll review without running the tests.');
    finish(b, t.id, 'PR #91: looks good from the diff. Tests were not run (you declined).');
  }
}

/* ---------------- S6 · schedule fires at 09:00 ---------------- */

export function msUntilNext(clockNow: number, hour: number): number {
  const d = new Date(clockNow);
  d.setHours(hour, 0, 0, 0);
  if (d.getTime() <= clockNow) d.setDate(d.getDate() + 1);
  return d.getTime() - clockNow;
}

export function startS6(b: Backend): Task {
  const t = b.newTask({
    agentId: 'seo-agent',
    workspaceId: 'company-site',
    prompt: 'Run the weekly SEO audit of the company site.',
    title: 'Weekly SEO audit',
    trigger: 'schedule',
    triggerLabel: 'Every Monday 09:00',
    priority: 1,
  });
  b.setStep(t.id, 'Scheduled 09:00');
  b.db.taskScenario[t.id] = 's6';
  b.db.liveTaskIds.push(t.id);
  b.engine.start(s6(b, t), { taskIds: new Set([t.id]) });
  return t;
}

function* s6(b: Backend, t: Task): ScenarioGen {
  yield* wait(msUntilNext(b.clock.now(), 9));
  b.notify(
    'schedule',
    'Weekly SEO audit started',
    'Schedule “Every Monday 09:00”',
    `/tasks/${t.id}`,
  );
  begin(b, t, 'Crawling pages · 1/2');
  yield* tool(
    b,
    t.id,
    'browser.open_page',
    'Crawl company.example (24 pages)',
    { url: 'https://company.example' },
    { ok: true, summary: '24 pages', output: '2 broken links, 3 missing meta descriptions' },
    1500,
  );
  b.setStep(t.id, 'Writing the audit · 2/2');
  yield* stream(
    b,
    t.id,
    'Found 2 broken links and 3 pages without a meta description. I drafted fixes in the report.',
  );
  usage(b, t.id, 31_000);
  finish(
    b,
    t.id,
    '## SEO audit\n\n- 2 broken links (/blog/launch, /pricing-old)\n- 3 pages without meta description\n- Largest page: /gallery (3.1 MB)',
  );
}

/* ---------------- S7 · integration token expires ---------------- */

export function runS7(b: Backend): void {
  const gh = b.db.integrations.find((i) => i.id === 'github');
  if (!gh) return;
  gh.status = 'expired';
  b.notify(
    'integration',
    'GitHub needs reconnecting',
    'The access token expired. Agents using GitHub will fail until you reconnect.',
    '/integrations/github',
  );
  b.addAudit({
    agentId: null,
    taskId: null,
    action: 'GitHub token expired',
    decision: 'stopped',
    by: 'policy',
  });
  b.changed('integrations');
}

/* ---------------- generic task (createTask, retry, follow-up messages) ---------------- */

const EDIT_WORDS = /\b(fix|add|change|edit|update|write|refactor|rename|create|implement)\b/i;

export function* genericTask(b: Backend, t: Task, opts: { followUp?: string } = {}): ScenarioGen {
  const agent = b.agent(t.agentId);
  if (opts.followUp === undefined) begin(b, t, 'Reading · 1/3');
  else {
    b.setStatus(t.id, 'running');
    b.setStep(t.id, 'Reading · 1/3');
  }
  const prompt = opts.followUp ?? t.prompt;
  const ws = b.workspace(t.workspaceId);
  const folder = ws.folders.find((f) => f.access !== 'none')?.path ?? '.';
  yield* stream(
    b,
    t.id,
    `On it. I’ll look at ${folder}/ first, then answer: “${prompt.length > 80 ? prompt.slice(0, 77) + '…' : prompt}”`,
  );
  yield* tool(
    b,
    t.id,
    'Glob',
    `List ${folder}/**`,
    { pattern: `${folder}/**` },
    { ok: true, summary: `${b.rng.int(12, 240)} files`, output: '…' },
  );
  yield* tool(
    b,
    t.id,
    'Read',
    `Read ${folder}/README.md`,
    { path: `${folder}/README.md` },
    { ok: true, summary: `${b.rng.int(20, 180)} lines`, output: '…' },
  );
  usage(b, t.id, b.rng.int(12_000, 48_000));
  const wantsEdit = EDIT_WORDS.test(prompt) && agent.permissionLevel !== 'read_only';
  const writable = ws.folders.find((f) => f.access === 'write');
  if (wantsEdit && writable) {
    const path = `${writable.path}/notes-${t.id.toLowerCase()}.md`;
    const file = { path, change: 'added' as const, additions: b.rng.int(8, 60), deletions: 0 };
    b.setStep(t.id, 'Editing · 2/3');
    if (agent.permissionLevel === 'assisted' && !ruleAllows(b, agent.id, ws.id, path)) {
      const a = b.requestApproval({
        taskId: t.id,
        workspaceId: ws.id,
        agentId: agent.id,
        kind: 'edit',
        title: `Create ${path}`,
        reason: 'Write the result into the workspace.',
        policyReason: 'Assisted → edits need approval',
        risk: 'low',
        files: [file],
      });
      const d = yield* awaitDecision(a.id);
      b.setStatus(t.id, 'running');
      if (approved(d)) b.event(t.id, { type: 'file.changed', ...file });
      else
        yield* stream(
          b,
          t.id,
          `OK, I won’t write any files${d.note ? ` (“${d.note}”)` : ''}. Here is the answer instead.`,
        );
    } else {
      b.addAudit({
        agentId: agent.id,
        taskId: t.id,
        action: `Create ${path}`,
        decision: 'allowed',
        by: agent.permissionLevel === 'autonomous' ? 'policy' : 'rule',
      });
      b.event(t.id, { type: 'file.changed', ...file });
    }
  }
  b.setStep(t.id, 'Answering · 3/3');
  yield* stream(b, t.id, 'Done. Here is a short summary of what I found and what I would do next.');
  finish(
    b,
    t.id,
    `## Summary\n\n${agent.name} looked at ${ws.name} for: “${prompt}”.\n\n- Read the project structure and README\n- Next step: review the suggestions and tell me what to change`,
  );
}

/* ---------------- follow-up after a seeded approval ---------------- */

export function* resumeAfterDecision(
  b: Backend,
  taskId: string,
  result: DecisionResult,
): ScenarioGen {
  const t = b.task(taskId);
  const a: Approval | undefined = b.db.approvals.find(
    (x) => x.taskId === taskId && x.decidedAt !== null,
  );
  b.setStatus(taskId, 'running');
  let ok = true;
  if (result.decision === 'approve' || result.decision === 'always_allow') {
    if (a?.command) {
      yield* tool(
        b,
        taskId,
        'Bash',
        a.command,
        { command: a.command },
        { ok: true, summary: '45 passed', output: 'Tests  45 passed (45)' },
        1200,
      );
    } else if (a?.kind === 'external') {
      yield* tool(
        b,
        taskId,
        'slack.post_message',
        'Post to #marketing',
        { channel: '#marketing' },
        { ok: true, summary: 'Posted', output: 'ts=1764432000.0042' },
      );
    } else {
      for (const f of a?.files ?? []) {
        b.event(taskId, {
          type: 'file.changed',
          path: f.path,
          change: f.change,
          additions: f.additions,
          deletions: f.deletions,
        });
        yield* wait(300);
      }
    }
    yield* stream(b, taskId, 'Done, thanks for approving.');
  } else {
    ok = false;
    yield* stream(
      b,
      taskId,
      `Understood, I skipped that step${result.note ? ` (“${result.note}”)` : ''}.`,
    );
  }
  finish(b, taskId, ok ? `${t.title}: done.` : `${t.title}: finished without the denied step.`);
  // a seeded workflow task (T-141) also moves its run forward
  if (t.workflowRunId) {
    const run = b.db.workflowRuns.find((r) => r.id === t.workflowRunId);
    const entry = run && Object.entries(run.nodes).find(([, n]) => n.taskId === taskId);
    if (run && entry) {
      b.patchNode(run.id, entry[0], {
        status: ok ? 'succeeded' : 'failed',
        endedAt: b.now(),
        output: ok ? 'Tests pass' : 'Skipped',
      });
      for (const [id, n] of Object.entries(run.nodes))
        if (n.status === 'pending')
          b.patchNode(run.id, id, {
            status: ok ? 'succeeded' : 'skipped',
            startedAt: b.now(),
            endedAt: b.now(),
          });
      b.patchRun(run.id, {
        status: ok ? 'succeeded' : 'failed',
        endedAt: b.now(),
        error: ok ? null : 'Test step denied',
      });
    }
  }
}

/* ---------------- dev panel: injected events ---------------- */

export function inject(b: Backend, kind: 'approval' | 'failure' | 'question'): Task {
  const t = b.newTask({
    agentId: 'dev-assistant',
    workspaceId: 'ecommerce',
    prompt: `Injected ${kind} (dev panel)`,
    title: `Injected ${kind}`,
  });
  b.startTask(t.id, () => injected(b, t, kind), `inject-${kind}`);
  return t;
}

function* injected(b: Backend, t: Task, kind: 'approval' | 'failure' | 'question'): ScenarioGen {
  begin(b, t, 'Injected');
  if (kind === 'failure') {
    yield* tool(
      b,
      t.id,
      'Bash',
      'npm run build',
      { command: 'npm run build' },
      { ok: false, summary: 'exit 1', output: 'Type error in src/lib/price.ts:12' },
    );
    b.failTask(t.id, 'Build failed: type error in src/lib/price.ts:12', 'tool_failed');
    return;
  }
  if (kind === 'question') {
    const q = b.ask(t.id, 'Which branch should I use?', ['main', 'develop']);
    const ans = yield* awaitAnswer(q);
    b.event(t.id, { type: 'question.answer', questionId: q, answer: ans });
    b.setStatus(t.id, 'running');
    finish(b, t.id, `Used branch ${ans}.`);
    return;
  }
  const a = b.requestApproval({
    taskId: t.id,
    workspaceId: t.workspaceId,
    agentId: t.agentId,
    kind: 'edit',
    title: 'Edit src/lib/price.ts',
    reason: 'Injected from the dev panel.',
    policyReason: 'Assisted → edits need approval',
    risk: 'medium',
    files: [{ path: 'src/lib/price.ts', change: 'modified', additions: 4, deletions: 1 }],
  });
  const d = yield* awaitDecision(a.id);
  b.setStatus(t.id, 'running');
  if (approved(d))
    b.event(t.id, {
      type: 'file.changed',
      path: 'src/lib/price.ts',
      change: 'modified',
      additions: 4,
      deletions: 1,
    });
  finish(b, t.id, approved(d) ? 'Edited src/lib/price.ts.' : 'Edit denied; nothing changed.');
}

/* ---------------- workflows (S5 = this runner on “Blog post pipeline”) ---------------- */

const NODE_OUTPUT: Record<string, string> = {
  research: '5 sources on the topic, each with a one-line summary.',
  write: 'Draft: 1,150 words, friendly tone, 3 sections.',
  review: 'Looks good, 2 suggestions.',
  test: 'Tests pass (45/45).',
};

export function startWorkflowRun(
  b: Backend,
  workflowId: string,
  trigger: 'manual' | 'schedule' = 'manual',
) {
  const w = b.workflow(workflowId);
  const run = {
    id: nextId(b.db, 'run', 'wr-'),
    workflowId: w.id,
    workflowVersion: w.version,
    trigger,
    status: 'queued' as const,
    startedAt: b.now(),
    endedAt: null,
    error: null,
    nodes: Object.fromEntries(
      w.nodes.map((n) => [
        n.id,
        {
          status: 'pending' as const,
          taskId: null,
          approvalId: null,
          output: null,
          startedAt: null,
          endedAt: null,
        },
      ]),
    ),
  };
  b.db.workflowRuns.unshift(run);
  b.db.liveRunIds.push(run.id);
  w.lastRunAt = b.now();
  b.changed('workflowRuns', 'workflows');
  const owned = new Set<string>();
  b.engine.start(workflowRun(b, run.id, w, owned), { taskIds: owned, runId: run.id });
  return b.run(run.id);
}

function* workflowRun(b: Backend, runId: string, w: Workflow, owned: Set<string>): ScenarioGen {
  b.patchRun(runId, { status: 'running' });
  const byId = new Map(w.nodes.map((n) => [n.id, n]));
  const fill = (s: string) =>
    s
      .replace(/\{\{inputs\.(\w+)\}\}/g, (_, k: string) => w.inputs[k] ?? k)
      .replace(
        /\{\{nodes\.(\w+)\.output\}\}/g,
        (_, k: string) => b.run(runId).nodes[k]?.output ?? '',
      )
      .replace(/\{\{date\}\}/g, b.now().slice(0, 10));
  for (const level of levels(
    w.nodes.map((n) => n.id),
    w.edges,
  )) {
    for (const id of level) b.patchNode(runId, id, { status: 'running', startedAt: b.now() });
    for (const id of level) {
      const node = byId.get(id) as WorkflowNode;
      if (node.type === 'agent') {
        const t = b.newTask({
          agentId: node.agentId,
          workspaceId: w.workspaceId,
          prompt: fill(node.prompt),
          title: `${w.name}: ${node.label}`,
          trigger: 'workflow',
          triggerLabel: w.name,
          workflowRunId: runId,
        });
        owned.add(t.id);
        b.db.liveTaskIds.push(t.id);
        b.patchNode(runId, id, { taskId: t.id });
        begin(b, t, node.label);
        yield* stream(b, t.id, `Working on: ${t.prompt}`);
        yield* tool(
          b,
          t.id,
          node.agentId === 'research-agent' ? 'browser.search_web' : 'Read',
          node.label,
          {},
          { ok: true, summary: 'ok', output: '…' },
          900,
        );
        usage(b, t.id, b.rng.int(15_000, 40_000));
        const output = NODE_OUTPUT[id] ?? `${node.label}: done.`;
        finish(b, t.id, output);
        b.patchNode(runId, id, { status: 'succeeded', output, endedAt: b.now() });
      } else if (node.type === 'approval') {
        const a = b.requestApproval({
          taskId: null,
          workflowRunId: runId,
          workspaceId: w.workspaceId,
          agentId: null,
          kind: 'workflow',
          title: `Approve “${w.name}” before ${byId.get(w.edges.find(([f]) => f === id)?.[1] ?? '')?.label ?? 'continuing'}`,
          reason: b.run(runId).nodes.write?.output ?? 'Review the previous step’s output.',
          policyReason: 'Approval node in the workflow',
          risk: 'low',
        });
        b.patchNode(runId, id, { status: 'waiting', approvalId: a.id });
        b.patchRun(runId, { status: 'waiting_approval' });
        const d = yield* awaitDecision(a.id);
        if (!approved(d)) {
          b.patchNode(runId, id, {
            status: 'failed',
            endedAt: b.now(),
            output: d.note ?? 'Rejected',
          });
          for (const [nid, n] of Object.entries(b.run(runId).nodes))
            if (n.status === 'pending') b.patchNode(runId, nid, { status: 'skipped' });
          b.patchRun(runId, {
            status: 'failed',
            endedAt: b.now(),
            error: d.decision === 'timeout' ? 'Approval timed out' : `Rejected at “${node.label}”`,
          });
          b.notify(
            'task_failed',
            `${w.name} stopped`,
            'The approval step was rejected.',
            `/workflows/${w.id}`,
          );
          return;
        }
        b.patchNode(runId, id, { status: 'succeeded', endedAt: b.now(), output: 'Approved' });
        b.patchRun(runId, { status: 'running' });
      } else if (node.type === 'delay') {
        yield* wait(node.minutes * 60_000);
        b.patchNode(runId, id, {
          status: 'succeeded',
          endedAt: b.now(),
          output: `Waited ${node.minutes} min`,
        });
      } else {
        yield* wait(600);
        const output =
          node.type === 'action'
            ? `${node.tool}: ${fill(Object.values(node.params)[0] ?? '')}`
            : node.type === 'notify'
              ? fill(node.message)
              : 'true';
        if (node.type === 'notify')
          b.notify('task_completed', w.name, output, `/workflows/${w.id}`);
        b.patchNode(runId, id, { status: 'succeeded', endedAt: b.now(), output });
      }
    }
  }
  b.patchRun(runId, { status: 'succeeded', endedAt: b.now() });
  b.notify('task_completed', `${w.name} finished`, 'All steps succeeded.', `/workflows/${w.id}`);
}

/** Task scenarios by id, so Retry can run the same story again (S3 re-checks folder access). */
export const TASK_BODIES: Record<string, (b: Backend, t: Task) => ScenarioGen> = {
  s1,
  s2,
  s3,
  s4,
  s6: (b, t) => s6(b, t),
  generic: (b, t) => genericTask(b, t),
};
