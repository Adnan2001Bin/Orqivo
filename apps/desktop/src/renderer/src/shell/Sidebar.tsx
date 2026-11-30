import {
  Button,
  cn,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
  IconButton,
  Tooltip,
} from '@orqivo/ui';
import { Link } from '@tanstack/react-router';
import { ChevronsUpDown, Plus, Search } from 'lucide-react';
import { useEntitlements, useWorkspaces } from '@/client';
import { useShellCounts } from './live-counts';
import { NAV_GROUPS, SETTINGS_ITEM, type NavItem } from './nav';
import { useNewTask } from './new-task';
import { useWorkspaceScope } from './workspace-scope';

const ALL = '__all__';

function Logo() {
  return (
    <span
      aria-hidden
      className="grid size-8 flex-none place-items-center rounded-in bg-accent font-display text-sm text-accent-fg glow-primary"
    >
      O
    </span>
  );
}

function WorkspaceSwitcher({ rail }: { rail: boolean }) {
  const { data: workspaces = [] } = useWorkspaces();
  const { workspaceId, setWorkspaceId } = useWorkspaceScope();
  const current = workspaces.find((w) => w.id === workspaceId);
  const label = current?.name ?? 'All workspaces';
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={rail ? `Workspace: ${label}` : undefined}
        className={cn(
          'flex w-full min-w-0 cursor-pointer items-center gap-2.5 rounded-in p-1.5 text-left outline-none hover:bg-surface-2 focus-visible:ring-2 focus-visible:ring-accent',
          rail && 'justify-center',
        )}
      >
        <Logo />
        {rail ? null : (
          <>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="text-[13px] font-semibold text-ink">Orqivo</span>
              <span className="truncate text-[11px] text-ink-2">{label}</span>
            </span>
            <ChevronsUpDown aria-hidden className="size-4 flex-none text-ink-2" />
          </>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-60">
        <DropdownMenuLabel>Workspace</DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={workspaceId ?? ALL}
          onValueChange={(v) => setWorkspaceId(v === ALL ? null : v)}
        >
          <DropdownMenuRadioItem value={ALL}>All workspaces</DropdownMenuRadioItem>
          {workspaces.map((w) => (
            <DropdownMenuRadioItem key={w.id} value={w.id}>
              {w.name}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function NavLink({ item, rail, count }: { item: NavItem; rail: boolean; count?: number }) {
  const Icon = item.icon;
  const link = (
    <Link
      to={item.to}
      activeOptions={{ exact: item.to === '/' }}
      aria-label={rail ? (count ? `${item.label}, ${count} new` : item.label) : undefined}
      className={cn(
        'group relative flex h-8 min-w-0 items-center gap-2.5 rounded-in px-2.5 text-[13px] text-ink-2 outline-none transition-colors hover:bg-surface-2 hover:text-ink focus-visible:ring-2 focus-visible:ring-accent',
        'data-[status=active]:bg-accent/12 data-[status=active]:font-semibold data-[status=active]:text-ink',
        rail && 'w-10 justify-center px-0',
      )}
    >
      <Icon aria-hidden className="size-4 flex-none group-data-[status=active]:text-accent-ink" />
      {rail ? null : <span className="min-w-0 flex-1 truncate">{item.label}</span>}
      {count ? (
        <span
          data-testid={item.badge ? `${item.badge}-badge` : undefined}
          className={cn(
            'grid place-items-center rounded-full bg-accent font-mono font-bold text-accent-fg',
            // rail: a small badge on the icon's corner, kept inside the link so nothing clips it
            rail
              ? 'absolute right-0.5 top-0.5 h-4 min-w-4 px-[3px] text-[9px] leading-none ring-2 ring-chrome'
              : 'h-[18px] min-w-[18px] px-1 text-[10px]',
          )}
        >
          {count > 99 ? '99+' : count}
          {rail ? null : <span className="sr-only"> new</span>}
        </span>
      ) : null}
    </Link>
  );
  return rail ? (
    <Tooltip content={item.label} side="right">
      {link}
    </Tooltip>
  ) : (
    link
  );
}

function PlanCard() {
  const { data } = useEntitlements();
  if (!data) return null;
  const title =
    data.plan === 'free_beta'
      ? 'Free beta'
      : data.plan.charAt(0).toUpperCase() + data.plan.slice(1);
  const sub =
    data.cohort === 'founding'
      ? 'Founding member · everything unlocked'
      : data.plan === 'free_beta'
        ? 'Everything unlocked during beta'
        : 'Your plan';
  return (
    <Link
      to="/settings/plan"
      className="block rounded-in border border-line bg-surface-2 p-3 outline-none hover:border-ink-2/50 focus-visible:ring-2 focus-visible:ring-accent"
    >
      <span className="block text-[13px] font-semibold text-ink">{title}</span>
      <span className="block text-[11px] text-ink-2">{sub}</span>
    </Link>
  );
}

export function Sidebar({ rail, onSearch }: { rail: boolean; onSearch: () => void }) {
  const { inbox } = useShellCounts();
  const { openNewTask } = useNewTask();
  return (
    <nav
      id="app-sidebar"
      aria-label="Main"
      data-rail={rail || undefined}
      className={cn(
        'flex h-full min-h-0 flex-none flex-col gap-1 border-r border-line bg-chrome p-2.5',
        rail ? 'w-[60px] items-center' : 'w-[232px]',
      )}
    >
      <WorkspaceSwitcher rail={rail} />
      {rail ? (
        <div className="flex flex-col items-center gap-1 py-1">
          <IconButton
            label="New task"
            variant="primary"
            icon={<Plus />}
            onClick={() => openNewTask()}
          />
          <IconButton
            label="Search (Ctrl K)"
            variant="ghost"
            icon={<Search />}
            onClick={onSearch}
          />
        </div>
      ) : (
        <div className="flex gap-1.5 py-1">
          <Button variant="primary" className="flex-1" onClick={() => openNewTask()}>
            <Plus aria-hidden /> New task
          </Button>
          <IconButton label="Search (Ctrl K)" icon={<Search />} onClick={onSearch} />
        </div>
      )}
      <div className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto overflow-x-hidden">
        {NAV_GROUPS.map((g) => (
          <div key={g.label} role="group" aria-label={g.label} className="flex flex-col gap-0.5">
            {rail ? (
              <span aria-hidden className="mx-auto my-1.5 h-px w-6 bg-line" />
            ) : (
              <span
                aria-hidden
                className="px-2.5 pb-1 pt-3 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-2"
              >
                {g.label}
              </span>
            )}
            {g.items.map((item) => (
              <NavLink
                key={item.to}
                item={item}
                rail={rail}
                count={item.badge === 'inbox' ? inbox : undefined}
              />
            ))}
          </div>
        ))}
        <div className={cn('mt-2 flex flex-col', rail && 'items-center')}>
          <NavLink item={SETTINGS_ITEM} rail={rail} />
        </div>
      </div>
      {rail ? null : <PlanCard />}
    </nav>
  );
}
