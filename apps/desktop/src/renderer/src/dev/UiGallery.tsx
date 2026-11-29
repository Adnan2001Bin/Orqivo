import {
  AreaChart,
  Avatar,
  AvatarStack,
  BarChart,
  Button,
  Card,
  CardHeader,
  Chip,
  Combobox,
  CommandPalette,
  Dialog,
  DialogClose,
  DialogContent,
  DialogTrigger,
  Donut,
  EmptyState,
  Field,
  FilterChip,
  Gauge,
  HBarChart,
  Heatmap,
  IconButton,
  Input,
  Kbd,
  KpiCard,
  LiveDot,
  PageHeader,
  PermissionChip,
  Progress,
  Segmented,
  Select,
  Sheet,
  SheetClose,
  SheetContent,
  SheetTrigger,
  Sparkline,
  StatusChip,
  Stepper,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
  ThemePanel,
  Toggle,
  Tooltip,
  ViewTabs,
  toast,
  type ChipTone,
  type PermissionLevel,
  type TaskStatus,
} from '@orqivo/ui';
import {
  Bell,
  Bot,
  Filter,
  FolderOpen,
  LayoutGrid,
  List,
  Palette,
  Play,
  Plus,
  Search,
  Settings,
  Square,
  Trash2,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { TokenTable } from './TokenTable';

const STATUSES: TaskStatus[] = [
  'running',
  'completed',
  'needs_approval',
  'failed',
  'idle',
  'queued',
  'paused',
];
const PERMISSIONS: PermissionLevel[] = ['read_only', 'assisted', 'autonomous'];
const TONES: ChipTone[] = ['neutral', 'accent', 'ok', 'warn', 'bad', 'info', 'teal', 'pink', 'pro'];
const AGENTS = [
  'Dev Assistant',
  'Code Reviewer',
  'Tester',
  'Research Agent',
  'SEO Agent',
  'File Organizer',
];
const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={`${id}-h`} className="flex flex-col gap-3">
      <h2 id={`${id}-h`} className="font-display text-sm caps">
        {title}
      </h2>
      {children}
    </section>
  );
}

function Row({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-center gap-2">{children}</div>;
}

export function UiGallery() {
  const [toggle, setToggle] = useState(true);
  const [range, setRange] = useState<'today' | 'week' | 'month'>('today');
  const [filters, setFilters] = useState({ running: true, failed: false });
  const [agent, setAgent] = useState<string | null>('tester');
  const [palette, setPalette] = useState(false);

  return (
    <div className="min-h-screen bg-bg dot-grid">
      <div className="mx-auto grid max-w-[1400px] grid-cols-1 gap-6 p-6 lg:grid-cols-[300px_minmax(0,1fr)]">
        <div className="lg:sticky lg:top-6 lg:self-start">
          <Card className="flex flex-col gap-4">
            <CardHeader
              title="Theme studio"
              actions={<Palette className="size-4 text-ink-2" aria-hidden />}
            />
            <ThemePanel />
          </Card>
        </div>

        <div className="flex min-w-0 flex-col gap-8">
          <PageHeader
            icon={<LayoutGrid />}
            title="UI gallery"
            live
            status="Every component in every state · switch the theme on the left"
            actions={
              <>
                <Button variant="ghost">
                  <Settings aria-hidden /> Docs
                </Button>
                <Button variant="primary">
                  <Plus aria-hidden /> New task
                </Button>
              </>
            }
          />

          <Section id="tokens" title="Tokens">
            <Card>
              <TokenTable />
            </Card>
          </Section>

          <Section id="buttons" title="Buttons">
            <Card className="flex flex-col gap-3">
              {(['sm', 'md', 'lg'] as const).map((size) => (
                <Row key={size}>
                  <Button size={size} variant="primary">
                    <Play aria-hidden /> Primary
                  </Button>
                  <Button size={size}>Secondary</Button>
                  <Button size={size} variant="ghost">
                    Ghost
                  </Button>
                  <Button size={size} variant="danger">
                    <Trash2 aria-hidden /> Danger
                  </Button>
                  <Button size={size} variant="ok">
                    Approve
                  </Button>
                  <Button size={size} variant="stop">
                    <Square aria-hidden /> Stop all
                  </Button>
                  <Button size={size} variant="primary" disabled>
                    Disabled
                  </Button>
                </Row>
              ))}
              <Row>
                <IconButton label="Search" icon={<Search />} />
                <IconButton label="Notifications" icon={<Bell />} />
                <IconButton label="Settings" icon={<Settings />} variant="ghost" />
                <IconButton label="Add" icon={<Plus />} variant="primary" size="sm" />
                <IconButton label="Delete" icon={<Trash2 />} variant="danger" size="lg" />
              </Row>
            </Card>
          </Section>

          <Section id="chips" title="Chips">
            <Card className="flex flex-col gap-3">
              <Row>
                {STATUSES.map((s) => (
                  <StatusChip key={s} status={s} />
                ))}
              </Row>
              <Row>
                {PERMISSIONS.map((p) => (
                  <PermissionChip key={p} level={p} />
                ))}
              </Row>
              <Row>
                {TONES.map((t) => (
                  <Chip key={t} tone={t}>
                    {t === 'pro' ? 'Pro' : t}
                  </Chip>
                ))}
              </Row>
              <Row>
                <FilterChip
                  icon={<Filter />}
                  selected={filters.running}
                  onSelectedChange={(v) => setFilters((f) => ({ ...f, running: v }))}
                >
                  Running
                </FilterChip>
                <FilterChip
                  selected={filters.failed}
                  onSelectedChange={(v) => setFilters((f) => ({ ...f, failed: v }))}
                  onRemove={() => toast('Filter removed')}
                >
                  Failed
                </FilterChip>
              </Row>
            </Card>
          </Section>

          <Section id="forms" title="Forms">
            <Card className="grid gap-4 md:grid-cols-2">
              <Field label="Agent name" hint="Shown in the sidebar and in notifications.">
                {(ids) => <Input {...ids} placeholder="e.g. Release Notes Writer" />}
              </Field>
              <Field label="Workspace folder" error="This folder is protected (~/.ssh).">
                {(ids) => <Input {...ids} defaultValue="~/.ssh" />}
              </Field>
              <Field label="Instructions">
                {(ids) => <Textarea {...ids} placeholder="What should this agent do?" />}
              </Field>
              <div className="flex flex-col gap-4">
                <Field label="Permission level">
                  {(ids) => (
                    <Select
                      id={ids.id}
                      defaultValue="assisted"
                      options={[
                        { value: 'read_only', label: 'Read-only' },
                        { value: 'assisted', label: 'Assisted' },
                        { value: 'autonomous', label: 'Autonomous' },
                      ]}
                    />
                  )}
                </Field>
                <div className="flex flex-col gap-1.5">
                  <span className="text-xs font-semibold">Assign to agent</span>
                  <Combobox
                    aria-label="Assign to agent"
                    value={agent}
                    onValueChange={setAgent}
                    options={AGENTS.map((a) => ({
                      value: a.split(' ')[0]!.toLowerCase(),
                      label: a,
                    }))}
                  />
                </div>
                <label className="flex items-center gap-2.5 text-[13px]">
                  <Toggle
                    checked={toggle}
                    onCheckedChange={setToggle}
                    aria-label="Auto-approve reads"
                  />
                  Auto-approve reads
                </label>
                <label className="flex items-center gap-2.5 text-[13px] text-ink-2">
                  <Toggle disabled aria-label="Cloud sync (disabled)" />
                  Cloud sync (paid, later)
                </label>
              </div>
            </Card>
          </Section>

          <Section id="nav" title="Tabs & segmented">
            <ViewTabs
              aria-label="Task views"
              defaultValue="list"
              views={[
                { value: 'list', label: 'List', icon: <List /> },
                { value: 'board', label: 'Board', icon: <LayoutGrid /> },
                { value: 'calendar', label: 'Calendar' },
              ]}
              tools={
                <Segmented
                  aria-label="Range"
                  size="sm"
                  value={range}
                  onValueChange={setRange}
                  options={[
                    { value: 'today', label: 'Today' },
                    { value: 'week', label: 'Week' },
                    { value: 'month', label: 'Month' },
                  ]}
                />
              }
            >
              {['list', 'board', 'calendar'].map((v) => (
                <TabsContent key={v} value={v} className="px-1 pt-2 text-[13px] text-ink-2">
                  The {v} view of tasks · range: {range}
                </TabsContent>
              ))}
            </ViewTabs>
            <Card>
              <Tabs defaultValue="overview">
                <TabsList aria-label="Agent sections">
                  <TabsTrigger value="overview">Overview</TabsTrigger>
                  <TabsTrigger value="tools">Tools</TabsTrigger>
                  <TabsTrigger value="memory">Memory</TabsTrigger>
                </TabsList>
                <TabsContent value="overview" className="pt-3 text-[13px] text-ink-2">
                  Overview tab content.
                </TabsContent>
                <TabsContent value="tools" className="pt-3 text-[13px] text-ink-2">
                  Tools tab content.
                </TabsContent>
                <TabsContent value="memory" className="pt-3 text-[13px] text-ink-2">
                  Memory tab content.
                </TabsContent>
              </Tabs>
            </Card>
          </Section>

          <Section id="data" title="Data display">
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
              <KpiCard
                title="Tasks completed"
                value="259"
                caption="+12% vs last week"
                trend="good"
                aside={
                  <Sparkline
                    label="Tasks per day, last 7 days"
                    points={[28, 34, 31, 42, 39, 47, 38]}
                  />
                }
              />
              <KpiCard
                title="Failed"
                value="9"
                caption="+3 vs last week"
                trend="bad"
                aside={
                  <Sparkline
                    label="Failures per day"
                    tone="failed"
                    points={[2, 1, 3, 1, 0, 2, 4]}
                  />
                }
              />
              <KpiCard
                title="Approvals waiting"
                value="3"
                caption="oldest 6 min"
                aside={<Chip tone="warn">Needs you</Chip>}
              />
              <KpiCard
                title="Est. tokens"
                value="1.2M"
                caption="this week"
                aside={<Chip tone="accent">2 filters</Chip>}
              />
            </div>
            <Card className="flex flex-col gap-3">
              <Row>
                {AGENTS.map((a) => (
                  <Avatar key={a} name={a} />
                ))}
                <Avatar name="Tester" size="sm" />
                <Avatar name="Tester" size="lg" />
                <AvatarStack people={AGENTS.map((name) => ({ name }))} max={4} />
              </Row>
              <Row>
                <span className="inline-flex items-center gap-2 text-[13px]">
                  <LiveDot label="Live" /> 2 agents running
                </span>
                <span className="inline-flex items-center gap-1 text-[13px] text-ink-2">
                  Search <Kbd>Ctrl</Kbd>
                  <Kbd>K</Kbd>
                </span>
              </Row>
              <div className="grid gap-3 md:grid-cols-3">
                <Progress label="Run progress" value={42} showValue />
                <Progress label="Usage" value={88} tone="warn" showValue />
                <Progress label="Loading" />
              </div>
              <Stepper
                orientation="horizontal"
                current={1}
                steps={[
                  { label: 'Connect Claude' },
                  { label: 'Pick a template' },
                  { label: 'Choose a folder' },
                  { label: 'First task' },
                ]}
              />
            </Card>
            <EmptyState
              icon={<FolderOpen />}
              title="No workspaces yet"
              description="A workspace is a folder your agents may read or write. Add one to get started."
              actions={
                <>
                  <Button variant="primary">
                    <Plus aria-hidden /> Add workspace
                  </Button>
                  <Button variant="ghost">Learn more</Button>
                </>
              }
            />
          </Section>

          <Section id="overlays" title="Overlays">
            <Card>
              <Row>
                <Dialog>
                  <DialogTrigger asChild>
                    <Button>Open dialog</Button>
                  </DialogTrigger>
                  <DialogContent
                    title="Delete agent?"
                    description="Tester and its 624 runs will be removed. Its memories stay in the workspace."
                    footer={
                      <>
                        <DialogClose asChild>
                          <Button variant="ghost">Cancel</Button>
                        </DialogClose>
                        <DialogClose asChild>
                          <Button variant="stop">Delete</Button>
                        </DialogClose>
                      </>
                    }
                  />
                </Dialog>
                <Sheet>
                  <SheetTrigger asChild>
                    <Button>Open sheet</Button>
                  </SheetTrigger>
                  <SheetContent
                    title="Approval details"
                    description="Code Reviewer wants to run npm test"
                    footer={
                      <>
                        <SheetClose asChild>
                          <Button variant="danger">Deny</Button>
                        </SheetClose>
                        <SheetClose asChild>
                          <Button variant="ok">Approve</Button>
                        </SheetClose>
                      </>
                    }
                  >
                    <p className="text-[13px] text-ink-2">
                      Policy: commands need approval in Assisted mode.
                    </p>
                  </SheetContent>
                </Sheet>
                <Tooltip content="Stops every running agent now">
                  <Button variant="stop">
                    <Square aria-hidden /> Stop all
                  </Button>
                </Tooltip>
                <Button
                  onClick={() =>
                    toast.success('Task completed', { description: 'Tester added 12 tests' })
                  }
                >
                  Toast
                </Button>
                <Button onClick={() => setPalette(true)}>
                  Command palette <Kbd>Ctrl K</Kbd>
                </Button>
              </Row>
              <CommandPalette
                open={palette}
                onOpenChange={setPalette}
                items={[
                  {
                    id: 'new-task',
                    group: 'Actions',
                    label: 'New task',
                    icon: <Plus />,
                    shortcut: ['Ctrl', 'N'],
                    onSelect: () => toast('New task'),
                  },
                  {
                    id: 'new-agent',
                    group: 'Actions',
                    label: 'New agent',
                    icon: <Bot />,
                    onSelect: () => toast('New agent'),
                  },
                  {
                    id: 'settings',
                    group: 'Go to',
                    label: 'Settings',
                    icon: <Settings />,
                    keywords: ['preferences'],
                    onSelect: () => toast('Settings'),
                  },
                ]}
              />
            </Card>
          </Section>

          <Section id="charts" title="Charts">
            <div className="grid gap-3 xl:grid-cols-2">
              <Card>
                <CardHeader title="Tasks by agent" actions={<Chip tone="accent">2 filters</Chip>} />
                <BarChart
                  title="Tasks by agent"
                  unit="tasks"
                  yLabel="Tasks"
                  data={[
                    { label: 'Dev', value: 96 },
                    { label: 'Reviewer', value: 41 },
                    { label: 'Tester', value: 58 },
                    { label: 'Research', value: 22 },
                    { label: 'SEO', value: 14 },
                    { label: 'Files', value: 16 },
                  ]}
                />
              </Card>
              <Card>
                <CardHeader title="Tasks over time" />
                <AreaChart
                  title="Completed vs failed tasks per day"
                  data={WEEK.map((label, i) => ({
                    label,
                    done: [28, 34, 31, 42, 39, 47, 26][i]!,
                    failed: [2, 1, 3, 1, 0, 2, 0][i]!,
                  }))}
                  series={[
                    { key: 'done', label: 'Completed', tone: 'done' },
                    { key: 'failed', label: 'Failed', tone: 'failed' },
                  ]}
                />
              </Card>
              <Card>
                <CardHeader title="Task outcomes" />
                <Donut
                  title="Task outcomes this week"
                  sub="tasks"
                  segments={[
                    { label: 'Completed', value: 247, tone: 'done' },
                    { label: 'Failed', value: 9, tone: 'failed' },
                    { label: 'Waiting', value: 3, tone: 'waiting' },
                  ]}
                />
              </Card>
              <Card>
                <CardHeader
                  title="Scheduled tasks by agent"
                  actions={<span className="text-xs text-ink-2">next 7 days</span>}
                />
                <HBarChart
                  title="Scheduled tasks by agent, next 7 days"
                  max={15}
                  rows={[
                    ['Tester', 12],
                    ['SEO Agent', 7],
                    ['Dev Assistant', 5],
                    ['Research Agent', 3],
                  ].map(([name, value]) => ({
                    key: String(name),
                    name: String(name),
                    value: Number(value),
                    label: (
                      <>
                        <Avatar name={String(name)} size="sm" /> {name}
                      </>
                    ),
                  }))}
                />
              </Card>
              <Card>
                <CardHeader title="Activity by hour" />
                <Heatmap
                  title="Tasks by weekday and hour"
                  unit="tasks"
                  rowLabels={WEEK}
                  colLabels={Array.from({ length: 24 }, (_, h) => (h % 6 === 0 ? String(h) : ''))}
                  values={WEEK.map((_, d) =>
                    Array.from({ length: 24 }, (_, h) =>
                      h >= 8 && h <= 19 ? (d * 7 + h * 3) % 9 : (h + d) % 5 === 0 ? 1 : 0,
                    ),
                  )}
                />
              </Card>
              <Card className="flex items-center justify-around gap-4">
                <Gauge value={72} label="Success rate" />
                <Gauge value={91} label="Monthly limit" tone="waiting" />
              </Card>
            </div>
          </Section>
        </div>
      </div>
    </div>
  );
}
