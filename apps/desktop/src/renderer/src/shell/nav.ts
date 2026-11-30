import {
  Activity,
  Bot,
  Brain,
  FolderOpen,
  House,
  Inbox,
  ListChecks,
  Plug,
  Settings,
  Store,
  Workflow,
  type LucideIcon,
} from 'lucide-react';
import type { FileRouteTypes } from '@/routeTree.gen';

/** Any app route path (typed from the generated route tree). */
export type AppPath = FileRouteTypes['to'];

export interface NavItem {
  to: AppPath;
  label: string;
  icon: LucideIcon;
  /** Live count shown next to the item. */
  badge?: 'inbox';
}

/** Sidebar groups, as in the App shell wireframe (decision ui_nav = labeled sidebar). */
export const NAV_GROUPS: ReadonlyArray<{ label: string; items: NavItem[] }> = [
  {
    label: 'Work',
    items: [
      { to: '/', label: 'Home', icon: House },
      { to: '/agents', label: 'Agents', icon: Bot },
      { to: '/workspaces', label: 'Workspaces', icon: FolderOpen },
      { to: '/tasks', label: 'Tasks', icon: ListChecks },
    ],
  },
  {
    label: 'Automate',
    items: [
      { to: '/workflows', label: 'Workflows', icon: Workflow },
      { to: '/inbox', label: 'Inbox', icon: Inbox, badge: 'inbox' },
    ],
  },
  {
    label: 'Configure',
    items: [
      { to: '/integrations', label: 'Integrations', icon: Plug },
      { to: '/memory', label: 'Memory', icon: Brain },
      { to: '/marketplace', label: 'Marketplace', icon: Store },
    ],
  },
  { label: 'Insights', items: [{ to: '/monitoring', label: 'Monitoring', icon: Activity }] },
];

export const SETTINGS_ITEM: NavItem = { to: '/settings', label: 'Settings', icon: Settings };

/** Settings sub-pages (wf-settings: Account · Claude connection · Appearance · … · Advanced). */
export const SETTINGS_PAGES: ReadonlyArray<{ to: AppPath; label: string; chunk: string }> = [
  { to: '/settings/account', label: 'Account', chunk: 'C13' },
  { to: '/settings/claude', label: 'Claude connection', chunk: 'C13' },
  { to: '/settings/appearance', label: 'Appearance', chunk: 'C04' },
  { to: '/settings/notifications', label: 'Notifications', chunk: 'C13' },
  { to: '/settings/security', label: 'Security', chunk: 'C13' },
  { to: '/settings/data', label: 'Data', chunk: 'C13' },
  { to: '/settings/plan', label: 'Plan', chunk: 'C13' },
  { to: '/settings/advanced', label: 'Advanced', chunk: 'C13' },
];
