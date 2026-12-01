// Seed data mirroring the wireframes (docs/assets/wireframes.js: AGENTS, WS, TROWS, APPROVALS,
// INTEG, CAT, memory, marketplace, monitoring). All times are relative to `now`, so the data
// always looks fresh.
import type {
  Agent,
  Approval,
  AuditEntry,
  Integration,
  Memory,
  Notification,
  Rule,
  Settings,
  Task,
  TaskEvent,
  Template,
  TemplateAgent,
  Workflow,
  WorkflowRun,
  Workspace,
} from '@orqivo/shared';
import { DEFAULT_ASK_BEFORE } from '@orqivo/shared';
import { DB_VERSION, type DayStats, type MockDb } from './db';
import { createRng } from './rng';

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

export const DEFAULT_SETTINGS: Settings = {
  theme: {
    skin: 'phoenix',
    mode: 'system',
    accent: 'neon',
    font: 'auto',
    radius: 'auto',
    effects: 'auto',
    headingCase: 'auto',
  },
  // Default connection = the user's own Anthropic API key. Only a masked hint is ever stored.
  connection: { mode: 'api_key', apiKeyHint: 'sk-ant-•••• 7Hq2', provider: null },
  limits: { maxParallelSessions: 3, stopAfterMinutes: 30, defaultEffort: 'high', model: 'default' },
  security: {
    defaultPermission: 'read_only',
    protectedPaths: [
      '**/.env*',
      '~/.ssh',
      '~/.aws',
      '~/.config/gcloud',
      '**/*.pem',
      'Keychains',
      'Browser profiles',
    ],
    allowCommands: ['git status', 'git diff', 'git log', 'ls', 'npm test', 'pnpm lint'],
    blockCommands: [
      'rm -rf',
      'git push --force',
      'format',
      'curl | sh',
      'shutdown',
      'DROP DATABASE',
    ],
    approvalTimeoutHours: 24,
    stopAllPausesSchedules: true,
    stopAllRevertsChanges: false,
  },
  notifications: { desktop: true, sound: false },
  // Telemetry is opt-in (owner decision).
  privacy: { usageStats: false, crashReports: true },
  account: { email: null },
  onboarding: { completedAt: null },
};

export function seedDb(now: number, seed = 1): MockDb {
  const rng = createRng(seed);
  const at = (msAgo: number) => new Date(now - msAgo).toISOString();
  const ahead = (ms: number) => new Date(now + ms).toISOString();

  /* ---------- workspaces ---------- */
  const workspaces: Workspace[] = [
    {
      id: 'ecommerce',
      name: 'E-commerce',
      rootPath: 'C:\\projects\\furniture-shop',
      instructions:
        '# Furniture shop\n\nStack: Next.js 15 · Express API · MongoDB · Redux Toolkit.\n\n- Prices are stored in cents.\n- Run tests with `pnpm vitest --run`.\n- Changes to /payments always need approval.',
      folders: [
        { path: 'src', access: 'write' },
        { path: 'api', access: 'write' },
        { path: 'tests', access: 'write' },
        { path: 'docs', access: 'read' },
        { path: 'payments', access: 'read' },
      ],
      agentIds: ['dev-assistant', 'code-reviewer', 'tester'],
      fileCount: 1204,
      git: { branch: 'main', uncommitted: 2 },
      updatedAt: at(2 * MIN),
    },
    {
      id: 'saas',
      name: 'SaaS',
      rootPath: 'C:\\projects\\crm-saas',
      instructions: '# CRM SaaS\n\nMonorepo: client (React) and server (Node).',
      folders: [
        { path: 'client', access: 'write' },
        { path: 'server', access: 'write' },
        { path: 'tests', access: 'write' },
        { path: 'planning', access: 'read' },
      ],
      agentIds: ['tester', 'dev-assistant'],
      fileCount: 860,
      git: { branch: 'develop', uncommitted: 0 },
      updatedAt: at(HOUR),
    },
    {
      id: 'marketing',
      name: 'Marketing',
      rootPath: 'D:\\marketing',
      instructions: '# Marketing\n\nBrand voice: friendly, concrete, no hype.',
      folders: [
        { path: 'content', access: 'write' },
        { path: 'campaigns', access: 'write' },
        { path: 'research', access: 'read' },
      ],
      agentIds: ['research-agent', 'seo-agent'],
      fileCount: 312,
      git: null,
      updatedAt: at(3 * HOUR),
    },
    {
      id: 'company-site',
      name: 'Company site',
      rootPath: 'C:\\sites\\company',
      instructions: '# Company site\n\nAstro static site. Blog posts live in /blog.',
      folders: [
        { path: 'pages', access: 'write' },
        { path: 'blog', access: 'write' },
      ],
      agentIds: ['seo-agent'],
      fileCount: 214,
      git: { branch: 'main', uncommitted: 0 },
      updatedAt: at(DAY),
    },
    {
      id: 'personal',
      name: 'Personal',
      rootPath: 'C:\\Users\\me\\Documents',
      instructions: '# Personal files\n\nInvoices are named YYYY-MM vendor.pdf.',
      folders: [
        { path: 'Invoices', access: 'write' },
        { path: 'Downloads', access: 'read' },
      ],
      agentIds: ['file-organizer'],
      fileCount: 4021,
      git: null,
      updatedAt: at(9 * MIN),
    },
  ];

  /* ---------- agents ---------- */
  const agent = (
    a: Omit<
      Agent,
      'status' | 'createdAt' | 'updatedAt' | 'templateId' | 'askBefore' | 'memoryScopes'
    > &
      Partial<Pick<Agent, 'templateId' | 'askBefore' | 'memoryScopes'>>,
  ): Agent => ({
    status: 'idle',
    templateId: null,
    askBefore: { ...DEFAULT_ASK_BEFORE },
    memoryScopes: ['global', 'workspace', 'agent'],
    createdAt: at(40 * DAY),
    updatedAt: at(2 * DAY),
    ...a,
  });
  const agents: Agent[] = [
    agent({
      id: 'dev-assistant',
      name: 'Dev Assistant',
      role: 'Full-stack developer',
      instructions:
        'You are a careful full-stack developer. Explain the plan before editing. Keep changes small and tested.',
      permissionLevel: 'assisted',
      integrationIds: ['filesystem', 'terminal', 'github'],
      workspaceIds: ['ecommerce', 'saas'],
      allowCommands: ['git status', 'git diff', 'npm test', 'pnpm lint'],
      tags: ['React', 'Node'],
      templateId: 'full-stack-team',
      activity: 'Editing Checkout.tsx · 4/7',
      stats: { runs: 1204, successRate: 0.97, approvals: 41, avgDurationMs: 130_000 },
    }),
    agent({
      id: 'code-reviewer',
      name: 'Code Reviewer',
      role: 'Reviews PRs & diffs',
      instructions:
        'Review diffs for bugs, security issues and missing tests. Never change code yourself.',
      permissionLevel: 'read_only',
      integrationIds: ['filesystem', 'github'],
      workspaceIds: ['ecommerce'],
      allowCommands: [],
      tags: ['Review'],
      templateId: 'full-stack-team',
      activity: 'Wants to run npm test',
      stats: { runs: 318, successRate: 0.99, approvals: 0, avgDurationMs: 62_000 },
    }),
    agent({
      id: 'tester',
      name: 'Tester',
      role: 'Writes & runs tests',
      instructions: 'Write focused tests. Run the suite before and after every change.',
      permissionLevel: 'assisted',
      integrationIds: ['filesystem', 'terminal'],
      workspaceIds: ['saas', 'ecommerce'],
      allowCommands: ['npm test', 'pnpm vitest --run'],
      tags: ['Vitest', 'Playwright'],
      templateId: 'full-stack-team',
      activity: 'Added 12 tests · 5m ago',
      stats: { runs: 624, successRate: 0.94, approvals: 88, avgDurationMs: 220_000 },
    }),
    agent({
      id: 'research-agent',
      name: 'Research Agent',
      role: 'Market & competitor research',
      instructions:
        'Research with sources. Summarize in tables. Mark anything you could not verify.',
      permissionLevel: 'read_only',
      integrationIds: ['browser', 'filesystem'],
      workspaceIds: ['marketing'],
      allowCommands: [],
      tags: ['Web', 'Reports'],
      templateId: 'research-desk',
      memoryScopes: ['global', 'agent'],
      activity: 'Last run yesterday',
      stats: { runs: 156, successRate: 0.98, approvals: 2, avgDurationMs: 245_000 },
    }),
    agent({
      id: 'seo-agent',
      name: 'SEO Agent',
      role: 'Audits sites, writes meta',
      instructions: 'Audit pages for SEO issues and draft fixes. Ask before posting anywhere.',
      permissionLevel: 'assisted',
      integrationIds: ['browser', 'filesystem', 'slack'],
      workspaceIds: ['marketing', 'company-site'],
      allowCommands: [],
      tags: ['SEO'],
      templateId: 'content-agency',
      activity: 'Scheduled 09:00',
      stats: { runs: 92, successRate: 0.91, approvals: 17, avgDurationMs: 171_000 },
    }),
    agent({
      id: 'file-organizer',
      name: 'File Organizer',
      role: 'Sorts & renames documents',
      instructions: 'Sort files into dated folders. Never delete without asking.',
      permissionLevel: 'autonomous',
      integrationIds: ['filesystem'],
      workspaceIds: ['personal'],
      allowCommands: ['ls'],
      tags: ['Files'],
      templateId: 'file-organizer-team',
      askBefore: { delete: true, commands: false, external: true, outsideWrites: true },
      activity: 'Permission denied: ~/Downloads',
      stats: { runs: 45, successRate: 0.88, approvals: 5, avgDurationMs: 48_000 },
    }),
  ];

  /* ---------- tasks ---------- */
  const task = (
    t: Partial<Task> & Pick<Task, 'id' | 'title' | 'agentId' | 'workspaceId' | 'status'>,
  ): Task => ({
    prompt: t.title,
    trigger: 'manual',
    triggerLabel: null,
    workflowRunId: null,
    priority: 2,
    createdAt: at(HOUR),
    startedAt: null,
    endedAt: null,
    sessionId: null,
    usage: null,
    result: null,
    error: null,
    changedFiles: [],
    step: null,
    ...t,
  });
  const tasks: Task[] = [
    task({
      id: 'T-142',
      title: 'Analyze e-commerce project',
      prompt:
        'Analyze my furniture e-commerce project and identify the five most important improvements.',
      agentId: 'dev-assistant',
      workspaceId: 'ecommerce',
      status: 'needs_approval',
      priority: 3,
      createdAt: at(4 * MIN),
      startedAt: at(4 * MIN),
      step: 'Editing Checkout.tsx · 4/7',
      sessionId: 'sess-142',
      usage: { inputTokens: 48_200, outputTokens: 3_100, costUsdEstimate: 0.19 },
    }),
    task({
      id: 'T-141',
      title: 'Run npm test after fix',
      agentId: 'code-reviewer',
      workspaceId: 'ecommerce',
      status: 'needs_approval',
      priority: 3,
      trigger: 'workflow',
      triggerLabel: 'PR review on push',
      workflowRunId: 'wr-2',
      createdAt: at(12 * MIN),
      startedAt: at(12 * MIN),
      step: 'Wants to run npm test',
    }),
    task({
      id: 'T-140',
      title: 'Fix flaky cart test',
      agentId: 'tester',
      workspaceId: 'saas',
      status: 'running',
      priority: 2,
      createdAt: at(6 * MIN),
      startedAt: at(6 * MIN),
      step: 'Running pnpm vitest --run · 2/5',
    }),
    task({
      id: 'T-139',
      title: 'Weekly SEO audit',
      agentId: 'seo-agent',
      workspaceId: 'company-site',
      status: 'queued',
      priority: 1,
      trigger: 'schedule',
      triggerLabel: 'Every Monday 09:00',
      createdAt: at(30 * MIN),
      step: 'Scheduled 09:00',
    }),
    task({
      id: 'T-138',
      title: 'Sort Downloads folder',
      agentId: 'file-organizer',
      workspaceId: 'personal',
      status: 'failed',
      priority: 2,
      trigger: 'schedule',
      triggerLabel: 'Daily 18:00',
      createdAt: at(50 * MIN),
      startedAt: at(50 * MIN),
      endedAt: at(50 * MIN - 12_000),
      error: 'Permission denied: Downloads is read-only for File Organizer (workspace “Personal”).',
      step: 'Permission denied: ~/Downloads',
    }),
    task({
      id: 'T-137',
      title: 'Competitor pricing table',
      agentId: 'research-agent',
      workspaceId: 'marketing',
      status: 'completed',
      priority: 1,
      createdAt: at(HOUR + 5 * MIN),
      startedAt: at(HOUR + 5 * MIN),
      endedAt: at(HOUR + MIN),
      usage: { inputTokens: 91_000, outputTokens: 6_400, costUsdEstimate: 0.37 },
      result:
        '## Competitor pricing\n\n| Shop | Sofa (3-seat) | Delivery |\n|---|---|---|\n| NordHome | $1,190 | free over $500 |\n| Casa Loft | $1,340 | $59 |\n| Woodline | $990 | $79 |\n\nWe are mid-range on price and the only shop without free delivery.',
      changedFiles: [
        { path: 'research/competitor-pricing.md', change: 'added', additions: 42, deletions: 0 },
      ],
      step: 'Report saved · 4 sources',
    }),
    task({
      id: 'T-136',
      title: 'Blog post: research step',
      agentId: 'research-agent',
      workspaceId: 'marketing',
      status: 'completed',
      priority: 1,
      trigger: 'workflow',
      triggerLabel: 'Blog post pipeline',
      workflowRunId: 'wr-1',
      createdAt: at(2 * HOUR + 4 * MIN),
      startedAt: at(2 * HOUR + 4 * MIN),
      endedAt: at(2 * HOUR + MIN),
      result: '5 sources on “AI agents for small shops”, with one-line summaries.',
    }),
    task({
      id: 'T-135',
      title: 'Review PR #88',
      agentId: 'code-reviewer',
      workspaceId: 'ecommerce',
      status: 'completed',
      priority: 2,
      trigger: 'workflow',
      triggerLabel: 'PR review on push',
      workflowRunId: 'wr-2',
      createdAt: at(3 * HOUR + 2 * MIN),
      startedAt: at(3 * HOUR + 2 * MIN),
      endedAt: at(3 * HOUR + MIN),
      result:
        'PR #88 looks good. Two suggestions: extract the rounding helper and add a test for zero-quantity lines.',
    }),
    task({
      id: 'T-134',
      title: 'Generate API docs',
      agentId: 'dev-assistant',
      workspaceId: 'ecommerce',
      status: 'completed',
      priority: 1,
      createdAt: at(DAY),
      startedAt: at(DAY),
      endedAt: at(DAY - 5 * MIN - 30_000),
      changedFiles: [{ path: 'docs/api.md', change: 'added', additions: 214, deletions: 0 }],
      result: 'Documented 18 endpoints in docs/api.md.',
    }),
    task({
      id: 'T-133',
      title: 'Post weekly update to #marketing',
      agentId: 'seo-agent',
      workspaceId: 'company-site',
      status: 'needs_approval',
      priority: 2,
      createdAt: at(14 * MIN),
      startedAt: at(14 * MIN),
      step: 'Wants to post to Slack',
    }),
    task({
      id: 'T-132',
      title: 'Clean up /tmp-exports',
      agentId: 'file-organizer',
      workspaceId: 'personal',
      status: 'needs_approval',
      priority: 1,
      createdAt: at(HOUR + 2 * MIN),
      startedAt: at(HOUR + 2 * MIN),
      step: 'Wants to delete 14 files',
    }),
  ];

  /* ---------- events (sessions that already have history) ---------- */
  const events: Record<string, TaskEvent[]> = {};
  const ev = (taskId: string, msAgo: number, e: Record<string, unknown>) => {
    const list = (events[taskId] ??= []);
    list.push({ taskId, seq: list.length + 1, at: at(msAgo), ...e } as TaskEvent);
  };
  ev('T-142', 4 * MIN, { type: 'message.user', text: tasks[0]!.prompt });
  ev('T-142', 4 * MIN - 2000, { type: 'status', status: 'running' });
  ev('T-142', 4 * MIN - 4000, {
    type: 'message.delta',
    text: 'I’ll start by mapping the project structure and the checkout flow.',
  });
  ev('T-142', 4 * MIN - 6000, {
    type: 'tool.use',
    toolUseId: 'tu-1',
    tool: 'Glob',
    summary: 'List src/**/*.{ts,tsx}',
    input: { pattern: 'src/**/*.{ts,tsx}' },
  });
  ev('T-142', 4 * MIN - 7000, {
    type: 'tool.result',
    toolUseId: 'tu-1',
    ok: true,
    summary: '212 files',
    output: 'src/checkout/Checkout.tsx\nsrc/lib/price.ts\n…',
  });
  ev('T-142', 3 * MIN, {
    type: 'tool.use',
    toolUseId: 'tu-2',
    tool: 'Read',
    summary: 'Read src/checkout/Checkout.tsx',
    input: { path: 'src/checkout/Checkout.tsx' },
  });
  ev('T-142', 3 * MIN - 1000, {
    type: 'tool.result',
    toolUseId: 'tu-2',
    ok: true,
    summary: '184 lines',
    output: 'export function Checkout() { … }',
  });
  ev('T-142', 2 * MIN + 30_000, {
    type: 'message.delta',
    text: 'Checkout recalculates totals in three places with different rounding. I’d like to move that into one tested helper.',
  });
  ev('T-142', 2 * MIN, { type: 'permission.request', approvalId: 'A-1' });
  ev('T-142', 2 * MIN, { type: 'status', status: 'needs_approval' });
  ev('T-138', 50 * MIN, { type: 'status', status: 'running' });
  ev('T-138', 50 * MIN - 3000, {
    type: 'tool.use',
    toolUseId: 'tu-3',
    tool: 'Write',
    summary: 'Move 31 files into Downloads/2026-11',
    input: { path: 'Downloads/2026-11' },
  });
  ev('T-138', 50 * MIN - 4000, {
    type: 'tool.result',
    toolUseId: 'tu-3',
    ok: false,
    summary: 'Blocked by policy',
    output: 'Downloads is read-only for this agent.',
  });
  ev('T-138', 50 * MIN - 12_000, {
    type: 'error',
    message: tasks[4]!.error!,
    code: 'policy_denied',
  });
  ev('T-138', 50 * MIN - 12_000, { type: 'status', status: 'failed' });

  /* ---------- approvals ---------- */
  const approval = (
    a: Partial<Approval> & Pick<Approval, 'id' | 'kind' | 'title' | 'risk' | 'workspaceId'>,
  ): Approval => ({
    taskId: null,
    workflowRunId: null,
    agentId: null,
    reason: '',
    policyReason: '',
    status: 'pending',
    createdAt: at(MIN),
    expiresAt: ahead(24 * HOUR),
    decidedAt: null,
    decidedBy: null,
    note: null,
    files: [],
    command: null,
    ...a,
  });
  const approvals: Approval[] = [
    approval({
      id: 'A-1',
      taskId: 'T-142',
      agentId: 'dev-assistant',
      workspaceId: 'ecommerce',
      kind: 'edit',
      title: 'Edit 2 files in /src',
      reason:
        'Checkout recalculates totals in 3 places with different rounding. I’m moving it into one tested helper (improvement #1 in the report).',
      policyReason: 'Assisted → edits need approval',
      risk: 'medium',
      createdAt: at(2 * MIN),
      expiresAt: ahead(24 * HOUR - 2 * MIN),
      files: [
        {
          path: 'src/checkout/Checkout.tsx',
          change: 'modified',
          additions: 24,
          deletions: 9,
          diff: '-  const total = items.reduce((s, i) => s + i.price * i.qty, 0)\n-  const withTax = Math.round(total * 1.2)\n+  const { total, withTax } = sumLineItems(items, { taxRate })\n   return <Summary total={withTax} />',
        },
        {
          path: 'src/lib/price.ts',
          change: 'modified',
          additions: 6,
          deletions: 2,
          diff: '+export function sumLineItems(items: LineItem[], { taxRate }: { taxRate: number }) {\n+  const total = items.reduce((s, i) => s + i.priceCents * i.qty, 0)\n+  return { total, withTax: Math.round(total * (1 + taxRate)) }\n+}',
        },
      ],
    }),
    approval({
      id: 'A-2',
      taskId: 'T-141',
      agentId: 'code-reviewer',
      workspaceId: 'ecommerce',
      kind: 'command',
      title: 'Run: npm test',
      reason: 'I want to confirm the fix in PR #88 passes the existing suite before I approve it.',
      policyReason: 'Read-only → commands need approval',
      risk: 'low',
      command: 'npm test',
      createdAt: at(5 * MIN),
      expiresAt: ahead(24 * HOUR - 5 * MIN),
    }),
    approval({
      id: 'A-3',
      taskId: 'T-133',
      agentId: 'seo-agent',
      workspaceId: 'company-site',
      kind: 'external',
      title: 'Post message to Slack #marketing',
      reason: 'Weekly SEO summary: 3 pages improved, 2 broken links fixed.',
      policyReason: 'External communication always needs approval',
      risk: 'high',
      createdAt: at(12 * MIN),
      expiresAt: ahead(24 * HOUR - 12 * MIN),
    }),
    approval({
      id: 'A-4',
      taskId: 'T-132',
      agentId: 'file-organizer',
      workspaceId: 'personal',
      kind: 'delete',
      title: 'Delete 14 files in /tmp-exports',
      reason: 'These are export leftovers older than 90 days.',
      policyReason: 'Autonomous → deletes still need approval',
      risk: 'high',
      createdAt: at(HOUR),
      expiresAt: ahead(23 * HOUR),
      files: [{ path: 'tmp-exports/*.csv', change: 'deleted', additions: 0, deletions: 14 }],
    }),
  ];

  const rules: Rule[] = [
    {
      id: 'R-1',
      agentId: 'tester',
      workspaceId: 'saas',
      kind: 'edit',
      pattern: 'tests/**',
      createdAt: at(5 * DAY),
      sourceApprovalId: null,
    },
  ];

  /* ---------- workflows ---------- */
  const nextMonday9 = (() => {
    const d = new Date(now);
    d.setHours(9, 0, 0, 0);
    const add = (8 - d.getDay()) % 7 || (d.getTime() <= now ? 7 : 0);
    return d.getTime() + add * DAY;
  })();
  const workflows: Workflow[] = [
    {
      id: 'blog-pipeline',
      name: 'Blog post pipeline',
      description: 'Research a topic, draft a post, wait for your approval, then save it.',
      enabled: true,
      version: 7,
      trigger: {
        type: 'schedule',
        cron: '0 9 * * MON',
        label: 'Every Monday 09:00',
        missed: 'run_on_wake',
      },
      inputs: { topic: 'AI agents for small shops', tone: 'friendly' },
      workspaceId: 'marketing',
      nodes: [
        {
          id: 'research',
          type: 'agent',
          label: 'Research',
          agentId: 'research-agent',
          prompt: 'Find 5 sources on {{inputs.topic}}',
          retries: 2,
          position: { x: 0, y: 0 },
        },
        {
          id: 'write',
          type: 'agent',
          label: 'Write draft',
          agentId: 'seo-agent',
          prompt: 'Draft a {{inputs.tone}} post from {{nodes.research.output}}',
          retries: 1,
          position: { x: 260, y: 0 },
        },
        {
          id: 'approve',
          type: 'approval',
          label: 'Your approval',
          timeoutHours: 24,
          onChanges: 'write',
          position: { x: 520, y: 0 },
        },
        {
          id: 'publish',
          type: 'action',
          label: 'Save post',
          tool: 'fs.write',
          params: { path: 'content/{{date}}.md' },
          position: { x: 780, y: 0 },
        },
      ],
      edges: [
        ['research', 'write'],
        ['write', 'approve'],
        ['approve', 'publish'],
      ],
      lastRunAt: at(2 * HOUR + 4 * MIN),
      nextRunAt: new Date(nextMonday9).toISOString(),
      updatedAt: at(3 * DAY),
    },
    {
      id: 'pr-review',
      name: 'PR review on push',
      description: 'Review the pull request, then run the tests before approving.',
      enabled: true,
      version: 3,
      trigger: { type: 'manual' },
      inputs: { pr: '#88' },
      workspaceId: 'ecommerce',
      nodes: [
        {
          id: 'review',
          type: 'agent',
          label: 'Review diff',
          agentId: 'code-reviewer',
          prompt: 'Review PR {{inputs.pr}}',
          retries: 0,
          position: { x: 0, y: 0 },
        },
        {
          id: 'test',
          type: 'agent',
          label: 'Run tests',
          agentId: 'code-reviewer',
          prompt: 'Run npm test on PR {{inputs.pr}}',
          retries: 1,
          position: { x: 260, y: 0 },
        },
        {
          id: 'notify',
          type: 'notify',
          label: 'Notify me',
          message: 'PR {{inputs.pr}} reviewed',
          position: { x: 520, y: 0 },
        },
      ],
      edges: [
        ['review', 'test'],
        ['test', 'notify'],
      ],
      lastRunAt: at(3 * HOUR + 2 * MIN),
      nextRunAt: null,
      updatedAt: at(6 * DAY),
    },
  ];
  const done = (msAgo: number, taskId: string | null, output: string) => ({
    status: 'succeeded' as const,
    taskId,
    approvalId: null,
    output,
    startedAt: at(msAgo),
    endedAt: at(msAgo - MIN),
  });
  const workflowRuns: WorkflowRun[] = [
    {
      id: 'wr-1',
      workflowId: 'blog-pipeline',
      workflowVersion: 7,
      trigger: 'manual',
      status: 'succeeded',
      startedAt: at(2 * HOUR + 4 * MIN),
      endedAt: at(HOUR + 40 * MIN),
      error: null,
      nodes: {
        research: done(2 * HOUR + 4 * MIN, 'T-136', '5 sources'),
        write: done(2 * HOUR, null, 'Draft: 1,150 words'),
        approve: done(HOUR + 50 * MIN, null, 'Approved'),
        publish: done(HOUR + 41 * MIN, null, 'content/2026-11-29.md'),
      },
    },
    {
      id: 'wr-2',
      workflowId: 'pr-review',
      workflowVersion: 3,
      trigger: 'manual',
      status: 'running',
      startedAt: at(3 * HOUR + 2 * MIN),
      endedAt: null,
      error: null,
      nodes: {
        review: done(3 * HOUR + 2 * MIN, 'T-135', 'Looks good, 2 suggestions'),
        test: {
          status: 'waiting',
          taskId: 'T-141',
          approvalId: 'A-2',
          output: null,
          startedAt: at(12 * MIN),
          endedAt: null,
        },
        notify: {
          status: 'pending',
          taskId: null,
          approvalId: null,
          output: null,
          startedAt: null,
          endedAt: null,
        },
      },
    },
  ];

  /* ---------- memory ---------- */
  const memory = (m: Partial<Memory> & Pick<Memory, 'id' | 'content' | 'scope'>): Memory => ({
    workspaceId: m.scope === 'workspace' ? 'ecommerce' : null,
    agentId: null,
    pinned: false,
    status: 'saved',
    source: { kind: 'user' },
    createdAt: at(10 * DAY),
    updatedAt: at(10 * DAY),
    ...m,
  });
  const memories: Memory[] = [
    memory({
      id: 'M-1',
      scope: 'workspace',
      content: 'Stack: Next.js 15, Express API, MongoDB, Redux Toolkit',
      pinned: true,
    }),
    memory({
      id: 'M-2',
      scope: 'workspace',
      content: 'Prices are stored in cents; never use floats',
      pinned: true,
      source: { kind: 'task', taskId: 'T-128', agentId: 'dev-assistant' },
    }),
    memory({
      id: 'M-3',
      scope: 'workspace',
      content: 'Run tests with “pnpm vitest --run”',
      source: { kind: 'task', taskId: 'T-119', agentId: 'tester' },
    }),
    memory({
      id: 'M-4',
      scope: 'workspace',
      content: 'Payments folder needs approval for any change',
      pinned: true,
    }),
    memory({ id: 'M-5', scope: 'workspace', content: 'Staging URL: staging.furniture.test' }),
    memory({
      id: 'M-6',
      scope: 'global',
      content: 'Prefers short commit messages (conventional commits)',
    }),
    memory({
      id: 'M-7',
      scope: 'agent',
      agentId: 'research-agent',
      content: 'Always cite at least 3 sources and mark unverified claims',
    }),
    memory({
      id: 'M-8',
      scope: 'workspace',
      content: 'Backend uses Node.js + Express + MongoDB; frontend uses Redux Toolkit.',
      status: 'suggested',
      source: { kind: 'task', taskId: 'T-142', agentId: 'dev-assistant' },
      createdAt: at(3 * MIN),
      updatedAt: at(3 * MIN),
    }),
  ];

  /* ---------- integrations ---------- */
  const tools = (...names: string[]) =>
    names.map((n) => {
      const [name, risky] = n.endsWith('!') ? [n.slice(0, -1), true] : [n, false];
      return { id: name.toLowerCase().replace(/[^a-z0-9]+/g, '_'), name, description: name, risky };
    });
  const trig = (...names: string[]) =>
    names.map((n) => ({ id: n.toLowerCase().replace(/[^a-z0-9]+/g, '_'), name: n }));
  const integ = (
    i: Omit<Integration, 'usedByAgentIds' | 'command' | 'triggers'> &
      Partial<Pick<Integration, 'command' | 'triggers'>>,
  ): Integration => ({
    usedByAgentIds: [],
    command: null,
    triggers: [],
    ...i,
  });
  const integrations: Integration[] = [
    integ({
      id: 'filesystem',
      name: 'Filesystem',
      description: 'Read/write inside allowed folders',
      category: 'local',
      icon: 'folder',
      auth: 'local',
      status: 'builtin',
      tools: tools('Read', 'Write!', 'Edit!', 'Glob', 'Grep', 'Delete!'),
    }),
    integ({
      id: 'terminal',
      name: 'Terminal',
      description: 'Run commands under command policy',
      category: 'local',
      icon: 'terminal',
      auth: 'local',
      status: 'builtin',
      tools: tools('Run command!'),
    }),
    integ({
      id: 'github',
      name: 'GitHub',
      description: 'Repos, issues, pull requests, checks',
      category: 'dev',
      icon: 'github',
      auth: 'oauth2',
      status: 'connected',
      tools: tools(
        'List repos',
        'Read file',
        'Search code',
        'List issues',
        'Create issue!',
        'Comment!',
        'List pull requests',
        'Read pull request',
        'Create pull request!',
        'Merge pull request!',
        'List checks',
        'Read workflow run',
        'Create branch!',
        'Push commit!',
        'Request review!',
      ),
      triggers: trig('Pull request opened', 'Push to branch', 'Issue labeled'),
    }),
    integ({
      id: 'browser',
      name: 'Browser',
      description: 'Research the web (Playwright MCP)',
      category: 'local',
      icon: 'globe',
      auth: 'local',
      status: 'connected',
      tools: tools(
        'Open page',
        'Read page',
        'Search web',
        'Click',
        'Fill form!',
        'Screenshot',
        'Extract table',
        'Download file!',
      ),
    }),
    integ({
      id: 'slack',
      name: 'Slack',
      description: 'Read channels, post messages',
      category: 'communication',
      icon: 'hash',
      auth: 'oauth2',
      status: 'connected',
      tools: tools(
        'List channels',
        'Read channel',
        'Search messages',
        'Post message!',
        'Reply in thread!',
        'Add reaction!',
      ),
      triggers: trig('New message in channel', 'Mention'),
    }),
    integ({
      id: 'gmail',
      name: 'Gmail',
      description: 'Search, read, draft emails',
      category: 'communication',
      icon: 'mail',
      auth: 'oauth2',
      status: 'needs_setup',
      tools: tools(
        'Search mail',
        'Read thread',
        'Draft reply',
        'Send email!',
        'Label thread!',
        'Archive!',
      ),
      triggers: trig('New email', 'Email from contact'),
    }),
    integ({
      id: 'google-drive',
      name: 'Google Drive',
      description: 'Search & read documents',
      category: 'productivity',
      icon: 'file-text',
      auth: 'oauth2',
      status: 'needs_setup',
      tools: tools(
        'Search files',
        'Read document',
        'Read sheet',
        'Create document!',
        'Update document!',
        'Share file!',
      ),
      triggers: trig('File added to folder', 'File changed', 'Comment added'),
    }),
    integ({
      id: 'notion',
      name: 'Notion',
      description: 'Pages & databases',
      category: 'productivity',
      icon: 'notebook',
      auth: 'oauth2',
      status: 'needs_setup',
      tools: tools(
        'Search pages',
        'Read page',
        'Query database',
        'Create page!',
        'Update page!',
        'Add database row!',
      ),
      triggers: trig('Page created', 'Database row added', 'Page updated'),
    }),
    integ({
      id: 'postgres',
      name: 'PostgreSQL',
      description: 'Query databases (read-only default)',
      category: 'data',
      icon: 'database',
      auth: 'api_key',
      status: 'needs_setup',
      tools: tools('List tables', 'Describe table', 'Run query', 'Run write query!'),
    }),
    integ({
      id: 'linear',
      name: 'Linear',
      description: 'Issues & projects',
      category: 'dev',
      icon: 'list-todo',
      auth: 'oauth2',
      status: 'needs_setup',
      tools: tools('Search issues', 'Read issue', 'Create issue!', 'Update issue!', 'Comment!'),
      triggers: trig('Issue assigned', 'Issue status changed'),
    }),
    integ({
      id: 'internal-api',
      name: 'internal-api',
      description: 'stdio · node ./mcp/server.js',
      category: 'custom',
      icon: 'plug',
      auth: 'custom',
      status: 'connected',
      tools: tools('Get order', 'List customers', 'Refund order!'),
      command: 'node ./mcp/server.js --readonly',
    }),
  ];

  /* ---------- templates ---------- */
  const ta = (
    key: string,
    name: string,
    role: string,
    permissionLevel: TemplateAgent['permissionLevel'],
    integrationIds: string[],
    tags: string[] = [],
    allowCommands: string[] = [],
  ): TemplateAgent => ({
    key,
    name,
    role,
    instructions: `You are the ${name}. ${role}.`,
    permissionLevel,
    integrationIds,
    allowCommands,
    tags,
  });
  const tpl = (t: Template): Template => t;
  const templates: Template[] = [
    tpl({
      id: 'full-stack-team',
      name: 'Full-Stack Dev Team',
      kind: 'team',
      category: 'development',
      description: 'Dev, reviewer, tester and docs writer for a code project.',
      author: 'Orqivo',
      installs: 12_400,
      premium: false,
      featured: true,
      manifest: {
        agents: [
          ta(
            'dev',
            'Dev Assistant',
            'Full-stack developer',
            'assisted',
            ['filesystem', 'terminal', 'github'],
            ['React', 'Node'],
            ['git status', 'npm test'],
          ),
          ta(
            'reviewer',
            'Code Reviewer',
            'Reviews PRs & diffs',
            'read_only',
            ['filesystem', 'github'],
            ['Review'],
          ),
          ta(
            'tester',
            'Tester',
            'Writes & runs tests',
            'assisted',
            ['filesystem', 'terminal'],
            ['Vitest'],
            ['npm test'],
          ),
          ta('docs', 'Docs Writer', 'Keeps docs up to date', 'read_only', ['filesystem'], ['Docs']),
        ],
        workflows: [
          { name: 'PR review on push', trigger: 'manual' },
          { name: 'Nightly tests', trigger: 'schedule' },
        ],
        requiredIntegrationIds: ['github', 'terminal'],
        permissionsSummary:
          'Edit files in /src & /tests (with approval) · run npm test, npm run lint · read GitHub issues',
      },
    }),
    tpl({
      id: 'content-agency',
      name: 'Content Agency',
      kind: 'team',
      category: 'marketing',
      description: 'Research, writing, SEO, editing and publishing.',
      author: 'Orqivo',
      installs: 8_100,
      premium: false,
      featured: true,
      manifest: {
        agents: [
          ta('research', 'Researcher', 'Finds sources and facts', 'read_only', ['browser']),
          ta('writer', 'Writer', 'Drafts posts in the brand voice', 'assisted', ['filesystem']),
          ta('seo', 'SEO Agent', 'Audits pages and writes meta', 'assisted', [
            'browser',
            'filesystem',
          ]),
          ta('editor', 'Editor', 'Edits for clarity and tone', 'assisted', ['filesystem']),
          ta('publisher', 'Publisher', 'Posts approved content', 'assisted', ['notion', 'slack']),
        ],
        workflows: [
          { name: 'Blog post pipeline', trigger: 'schedule' },
          { name: 'Social snippets', trigger: 'manual' },
          { name: 'Monthly content report', trigger: 'schedule' },
        ],
        requiredIntegrationIds: ['browser', 'notion', 'slack'],
        permissionsSummary:
          'Edit files in /content (with approval) · browse the web · post to Slack only after you approve',
      },
    }),
    tpl({
      id: 'research-desk',
      name: 'Research Desk',
      kind: 'team',
      category: 'research',
      description: 'A researcher and a summarizer that cite their sources.',
      author: 'Orqivo',
      installs: 5_300,
      premium: false,
      featured: true,
      manifest: {
        agents: [
          ta('researcher', 'Research Agent', 'Market & competitor research', 'read_only', [
            'browser',
            'filesystem',
          ]),
          ta('summarizer', 'Summarizer', 'Turns findings into short briefs', 'read_only', [
            'filesystem',
          ]),
          ta('analyst', 'Analyst', 'Builds comparison tables', 'read_only', ['google-drive']),
        ],
        workflows: [{ name: 'Competitor monitor', trigger: 'schedule' }],
        requiredIntegrationIds: ['browser', 'google-drive'],
        permissionsSummary: 'Read-only: browse the web and read your files. Nothing is changed.',
      },
    }),
    tpl({
      id: 'business-assistant',
      name: 'Business Assistant',
      kind: 'team',
      category: 'business',
      description: 'Assistant, weekly reports and an inbox helper.',
      author: 'Orqivo',
      installs: 3_900,
      premium: false,
      featured: false,
      manifest: {
        agents: [
          ta('assistant', 'Assistant', 'Plans the week and follows up', 'assisted', [
            'google-drive',
          ]),
          ta('reports', 'Report Writer', 'Weekly numbers and summaries', 'read_only', [
            'google-drive',
            'postgres',
          ]),
          ta('inbox', 'Inbox Helper', 'Drafts replies (never sends)', 'assisted', ['gmail']),
        ],
        workflows: [{ name: 'Weekly report', trigger: 'schedule' }],
        requiredIntegrationIds: ['gmail', 'google-drive'],
        permissionsSummary:
          'Read mail and documents · draft replies · sending always needs approval',
      },
    }),
    tpl({
      id: 'file-organizer-team',
      name: 'File Organizer',
      kind: 'team',
      category: 'files',
      description: 'Sorts, renames and archives documents.',
      author: 'Orqivo',
      installs: 4_700,
      premium: false,
      featured: false,
      manifest: {
        agents: [
          ta('organizer', 'File Organizer', 'Sorts & renames documents', 'autonomous', [
            'filesystem',
          ]),
          ta('archivist', 'Archivist', 'Moves old files to an archive', 'assisted', ['filesystem']),
        ],
        workflows: [{ name: 'Daily tidy-up', trigger: 'schedule' }],
        requiredIntegrationIds: [],
        permissionsSummary:
          'Move and rename files in folders you pick · deletes always need approval',
      },
    }),
    tpl({
      id: 'personal-assistant',
      name: 'Personal Assistant',
      kind: 'team',
      category: 'personal',
      description: 'Everyday tasks, notes and reminders.',
      author: 'Orqivo',
      installs: 6_200,
      premium: false,
      featured: false,
      manifest: {
        agents: [
          ta('assistant', 'Personal Assistant', 'Everyday tasks & notes', 'assisted', [
            'filesystem',
            'browser',
          ]),
          ta('notes', 'Note Taker', 'Keeps tidy notes', 'assisted', ['filesystem']),
        ],
        workflows: [],
        requiredIntegrationIds: [],
        permissionsSummary: 'Edit notes in a folder you pick (with approval) · browse the web',
      },
    }),
    ...(
      [
        ['code-reviewer-agent', 'Code Reviewer', 'agent', 'development', 'Orqivo', 12_000, false],
        ['seo-auditor', 'SEO Auditor', 'agent', 'marketing', 'Orqivo', 8_000, false],
        ['standup-notes', 'Daily standup notes', 'workflow', 'business', 'Community', 2_000, false],
        ['invoice-organizer', 'Invoice organizer', 'agent', 'files', 'Community', 1_000, false],
        ['pr-changelog', 'PR → changelog', 'workflow', 'development', 'Orqivo', 3_000, false],
        [
          'competitor-monitor',
          'Competitor monitor',
          'workflow',
          'research',
          'Orqivo',
          4_000,
          false,
        ],
        ['cold-email', 'Cold email drafter', 'agent', 'business', 'Community', 900, false],
        ['client-report-pack', 'Client report pack', 'team', 'business', 'Creator', 0, true],
      ] as const
    ).map(([id, name, kind, category, author, installs, premium]) =>
      tpl({
        id,
        name,
        kind,
        category,
        description: `${name} by ${author}.`,
        author,
        installs,
        premium,
        featured: false,
        manifest: {
          agents: kind === 'workflow' ? [] : [ta(id, name, name, 'read_only', ['filesystem'])],
          workflows: kind === 'workflow' ? [{ name, trigger: 'manual' }] : [],
          requiredIntegrationIds: [],
          permissionsSummary: 'Read-only by default. You can raise the level after install.',
        },
      }),
    ),
  ];

  /* ---------- audit + notifications ---------- */
  const audit: AuditEntry[] = [
    {
      id: 'L-1',
      at: at(41 * MIN),
      agentId: 'seo-agent',
      taskId: 'T-133',
      action: 'Slack: post #marketing',
      decision: 'pending',
      by: 'policy',
    },
    {
      id: 'L-2',
      at: at(50 * MIN - 4000),
      agentId: 'file-organizer',
      taskId: 'T-138',
      action: 'Write Downloads/2026-11',
      decision: 'denied',
      by: 'policy',
    },
    {
      id: 'L-3',
      at: at(58 * MIN),
      agentId: 'code-reviewer',
      taskId: 'T-135',
      action: 'Bash: git diff main…fix/price',
      decision: 'allowed',
      by: 'allowlist',
    },
    {
      id: 'L-4',
      at: at(2 * HOUR),
      agentId: 'dev-assistant',
      taskId: 'T-134',
      action: 'Edit docs/api.md',
      decision: 'approved',
      by: 'user',
    },
  ];
  const notifications: Notification[] = [
    {
      id: 'N-1',
      at: at(2 * MIN),
      kind: 'approval',
      title: 'Dev Assistant wants to edit 2 files',
      body: 'E-commerce · T-142',
      read: false,
      href: '/inbox/A-1',
    },
    {
      id: 'N-2',
      at: at(50 * MIN),
      kind: 'task_failed',
      title: 'Sort Downloads folder failed',
      body: 'Permission denied: Downloads is read-only',
      read: false,
      href: '/tasks/T-138',
    },
    {
      id: 'N-3',
      at: at(HOUR),
      kind: 'task_completed',
      title: 'Competitor pricing table is ready',
      body: 'Research Agent · Marketing',
      read: true,
      href: '/tasks/T-137',
    },
    {
      id: 'N-4',
      at: at(3 * MIN),
      kind: 'memory',
      title: 'Dev Assistant suggested a memory',
      body: '“Backend uses Node.js + Express + MongoDB…”',
      read: false,
      href: '/memory',
    },
  ];

  /* ---------- 30 days of history (the last 7 match the Monitoring wireframe) ---------- */
  const last7 = { done: [28, 34, 31, 42, 39, 47, 26], fail: [2, 1, 3, 1, 0, 2, 0] };
  const history: DayStats[] = Array.from({ length: 30 }, (_, i) => {
    const day = new Date(now - (29 - i) * DAY).toISOString().slice(0, 10);
    const k = i - 23;
    const completed = k >= 0 ? last7.done[k]! : rng.int(18, 44);
    const failed = k >= 0 ? last7.fail[k]! : rng.int(0, 3);
    const inputTokens = completed * rng.int(30_000, 60_000);
    const outputTokens = Math.round(inputTokens * 0.07);
    return {
      day,
      completed,
      failed,
      usage: {
        inputTokens,
        outputTokens,
        costUsdEstimate: Math.round((inputTokens * 3 + outputTokens * 15) / 10_000) / 100,
      },
    };
  });
  const heatmap = Array.from({ length: 7 }, (_, d) =>
    Array.from({ length: 24 }, (_, h) =>
      h >= 8 && h <= 19 ? rng.int(0, 9) : d < 5 && rng.next() < 0.15 ? 1 : 0,
    ),
  );

  return {
    version: DB_VERSION,
    workspaces,
    agents,
    tasks,
    events,
    approvals,
    rules,
    workflows,
    workflowRuns,
    memories,
    integrations,
    templates,
    // the demo data is an account that finished onboarding a month ago
    settings: {
      ...structuredClone(DEFAULT_SETTINGS),
      account: { email: 'you@example.com' },
      onboarding: { completedAt: at(30 * DAY) },
    },
    entitlements: { plan: 'free_beta', cohort: 'founding' },
    runtime: {
      state: 'healthy',
      version: '2.1.4',
      path: 'C:\\Users\\me\\.local\\bin\\claude.exe',
      lastTestMs: 2100,
      checkedAt: at(MIN),
      message: null,
    },
    audit,
    notifications,
    history,
    agentHistory: {
      'dev-assistant': { tasks: 96, successRate: 0.97 },
      'code-reviewer': { tasks: 41, successRate: 0.99 },
      tester: { tasks: 58, successRate: 0.94 },
      'research-agent': { tasks: 22, successRate: 0.98 },
      'seo-agent': { tasks: 14, successRate: 0.91 },
      'file-organizer': { tasks: 16, successRate: 0.88 },
    },
    scheduledByAgent: [
      { agentId: 'tester', count: 12 },
      { agentId: 'seo-agent', count: 7 },
      { agentId: 'dev-assistant', count: 5 },
      { agentId: 'research-agent', count: 3 },
    ],
    heatmap,
    counters: {
      task: 142,
      approval: 4,
      rule: 1,
      memory: 8,
      audit: 4,
      notification: 4,
      run: 2,
      tool: 3,
      question: 0,
    },
    seedTaskMax: 142,
    liveTaskIds: [],
    liveRunIds: [],
    // seeded tasks that Retry should replay as a scenario
    taskScenario: { 'T-138': 's3' },
  };
}

/**
 * A brand-new install: no account, no key, no agents, workspaces or tasks. Templates, built-in
 * integrations and default settings are there, as they would be on a real first run.
 */
export function seedFirstRun(now: number, seed = 1): MockDb {
  const full = seedDb(now, seed);
  const day = (i: number) => new Date(now - (29 - i) * DAY).toISOString().slice(0, 10);
  const zero = { inputTokens: 0, outputTokens: 0, costUsdEstimate: 0 };
  return {
    ...full,
    workspaces: [],
    agents: [],
    tasks: [],
    events: {},
    approvals: [],
    rules: [],
    workflows: [],
    workflowRuns: [],
    memories: [],
    integrations: full.integrations.map((i) =>
      i.status === 'builtin' ? i : { ...i, status: 'needs_setup' as const },
    ),
    templates: full.templates,
    settings: {
      ...structuredClone(DEFAULT_SETTINGS),
      connection: { mode: 'api_key', apiKeyHint: null, provider: null },
    },
    runtime: { ...full.runtime, lastTestMs: null, checkedAt: new Date(now).toISOString() },
    audit: [],
    notifications: [],
    history: Array.from({ length: 30 }, (_, i) => ({
      day: day(i),
      completed: 0,
      failed: 0,
      usage: { ...zero },
    })),
    agentHistory: {},
    scheduledByAgent: [],
    heatmap: Array.from({ length: 7 }, () => Array.from({ length: 24 }, () => 0)),
    counters: {
      task: 0,
      approval: 0,
      rule: 0,
      memory: 0,
      audit: 0,
      notification: 0,
      run: 0,
      tool: 0,
      question: 0,
    },
    seedTaskMax: 0,
    liveTaskIds: [],
    liveRunIds: [],
    taskScenario: {},
  };
}
