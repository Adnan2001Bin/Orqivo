import {
  Avatar,
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  IconButton,
  Kbd,
  Tooltip,
} from '@orqivo/ui';
import { Link, useCanGoBack, useMatches, useNavigate, useRouter } from '@tanstack/react-router';
import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  CircleStop,
  CreditCard,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  User,
} from 'lucide-react';
import { Fragment } from 'react';
import { NotificationCenter } from './NotificationCenter';
import { resolveCrumbs } from './route-meta';
import { RuntimePill } from './RuntimePill';
import { useStopAllAction } from './stop-all';

export function Breadcrumb() {
  const matches = useMatches();
  const leaf = [...matches].reverse().find((m) => m.staticData.crumbs);
  const crumbs = leaf ? resolveCrumbs(leaf.staticData, leaf.params as Record<string, string>) : [];
  if (crumbs.length === 0) return null;
  return (
    <nav aria-label="Breadcrumb" className="min-w-0">
      <ol className="flex min-w-0 items-center gap-1 text-[13px]">
        {crumbs.map((c, i) => {
          const last = i === crumbs.length - 1;
          return (
            <Fragment key={`${c.label}-${i}`}>
              {i > 0 ? (
                <ChevronRight aria-hidden className="size-3.5 flex-none text-ink-2" />
              ) : null}
              <li className="min-w-0 truncate">
                {last || !c.to ? (
                  <span aria-current={last ? 'page' : undefined} className="text-ink">
                    {c.label}
                  </span>
                ) : (
                  <Link to={c.to} className="text-ink-2 hover:text-ink hover:underline">
                    {c.label}
                  </Link>
                )}
              </li>
            </Fragment>
          );
        })}
      </ol>
    </nav>
  );
}

function ProfileMenu() {
  const navigate = useNavigate();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Profile menu"
        className="cursor-pointer rounded-[8px] outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        <Avatar name="You" color="#5b7083" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={() => void navigate({ to: '/settings/account' })}>
          <User aria-hidden /> Account
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => void navigate({ to: '/settings/appearance' })}>
          <Palette aria-hidden /> Appearance
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => void navigate({ to: '/settings/plan' })}>
          <CreditCard aria-hidden /> Plan · Free beta
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function TopBar({
  sidebarCollapsed,
  onToggleSidebar,
}: {
  sidebarCollapsed: boolean;
  onToggleSidebar: () => void;
}) {
  const router = useRouter();
  const canGoBack = useCanGoBack();
  const { requestStopAll } = useStopAllAction();
  return (
    <header className="flex h-12 flex-none items-center gap-2 border-b border-line bg-chrome px-3">
      <Tooltip
        content={
          <span className="inline-flex items-center gap-1">
            {sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'} · <Kbd>Ctrl</Kbd>
            <Kbd>B</Kbd>
          </span>
        }
        side="bottom"
      >
        <IconButton
          aria-expanded={!sidebarCollapsed}
          aria-controls="app-sidebar"
          label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={undefined}
          variant="ghost"
          size="sm"
          icon={sidebarCollapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
          onClick={onToggleSidebar}
        />
      </Tooltip>
      <span aria-hidden className="mx-0.5 h-5 w-px bg-line" />
      <IconButton
        label="Back"
        variant="ghost"
        size="sm"
        icon={<ArrowLeft />}
        disabled={!canGoBack}
        onClick={() => router.history.back()}
      />
      <IconButton
        label="Forward"
        variant="ghost"
        size="sm"
        icon={<ArrowRight />}
        onClick={() => router.history.forward()}
      />
      <div className="ml-1 min-w-0 flex-1">
        <Breadcrumb />
      </div>
      <RuntimePill />
      <Tooltip
        content={
          <span className="inline-flex items-center gap-1">
            Ends every session · <Kbd>Ctrl</Kbd>
            <Kbd>Shift</Kbd>
            <Kbd>.</Kbd>
          </span>
        }
        side="bottom"
      >
        <Button variant="stop" size="sm" onClick={requestStopAll}>
          <CircleStop aria-hidden /> Stop all
        </Button>
      </Tooltip>
      <NotificationCenter />
      <ProfileMenu />
    </header>
  );
}
