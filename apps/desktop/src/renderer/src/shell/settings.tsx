import {
  Button,
  Card,
  Chip,
  EmptyState,
  PageHeader,
  StatusChip,
  ThemePanel,
  useTheme,
} from '@orqivo/ui';
import { Link, Outlet } from '@tanstack/react-router';
import { Hammer, Plus, Settings } from 'lucide-react';
import type { ReactNode } from 'react';
import { SETTINGS_PAGES } from './nav';

/** Settings frame: page header + sub-nav on the left, the section on the right. */
export function SettingsLayout() {
  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        icon={<Settings aria-hidden />}
        title="Settings"
        status="Saved on this computer"
      />
      <div className="grid grid-cols-[200px_minmax(0,1fr)] items-start gap-6">
        <nav aria-label="Settings" className="sticky top-0 flex flex-col gap-0.5">
          {SETTINGS_PAGES.map((p) => (
            <Link
              key={p.to}
              to={p.to}
              className="rounded-in px-3 py-2 text-[13px] text-ink-2 outline-none hover:bg-surface-2 hover:text-ink focus-visible:ring-2 focus-visible:ring-accent data-[status=active]:bg-accent/12 data-[status=active]:font-semibold data-[status=active]:text-ink"
            >
              {p.label}
            </Link>
          ))}
        </nav>
        <div className="min-w-0">
          <Outlet />
        </div>
      </div>
    </div>
  );
}

export function SettingsSection({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby="settings-section-title" className="flex flex-col gap-4">
      <div>
        <h2 id="settings-section-title" className="font-display text-base caps">
          {title}
        </h2>
        {description ? <p className="mt-1 text-[13px] text-ink-2">{description}</p> : null}
      </div>
      {children}
    </section>
  );
}

export function SettingsPlaceholder({
  title,
  chunk,
  description,
}: {
  title: string;
  chunk: string;
  description: string;
}) {
  return (
    <SettingsSection title={title} description={description}>
      <EmptyState
        icon={<Hammer aria-hidden />}
        title="Coming in the next build"
        description={`This section is built in chunk ${chunk}.`}
      />
    </SettingsSection>
  );
}

/** Settings › Appearance: the same switches as the Theme studio, saved to settings. */
export function AppearanceSettings() {
  const { resolved } = useTheme();
  return (
    <SettingsSection
      title="Appearance"
      description="Style, mode and accent for the whole app. Changes apply instantly and are saved."
    >
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,320px)] items-start gap-4">
        <Card className="p-5">
          <ThemePanel />
        </Card>
        <Card className="flex flex-col gap-4 p-5" aria-label="Preview">
          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-2">
            Preview · {resolved.skin} · {resolved.mode}
          </span>
          <h3 className="font-display text-sm caps">Dev Assistant</h3>
          <div className="flex flex-wrap gap-1.5">
            <StatusChip status="running" />
            <StatusChip status="needs_approval" />
            <Chip>React</Chip>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" size="sm" tabIndex={-1}>
              <Plus aria-hidden /> Primary
            </Button>
            <Button size="sm" tabIndex={-1}>
              Secondary
            </Button>
          </div>
        </Card>
      </div>
    </SettingsSection>
  );
}
