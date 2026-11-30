// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Avatar, AvatarStack, avatarColor, initialsOf } from './avatar';
import { Button, IconButton } from './button';
import { Chip, FilterChip, PermissionChip, STATUS_META, StatusChip, type TaskStatus } from './chip';
import { CommandPalette } from './command-palette';
import { EmptyState } from './empty-state';
import { Kbd, Progress, Skeleton, Stepper } from './feedback';
import { Combobox, Field, Input, Textarea } from './input';
import { KpiCard } from './kpi-card';
import {
  Dialog,
  DialogContent,
  DialogTrigger,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Sheet,
  SheetContent,
  SheetTrigger,
} from './overlay';
import { PageHeader } from './page-header';
import { Segmented, Tabs, TabsContent, TabsList, TabsTrigger, ViewTabs } from './tabs';
import { Toggle } from './toggle';

describe('Button', () => {
  it('is a type=button by default and fires onClick', async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Run</Button>);
    const btn = screen.getByRole('button', { name: 'Run' });
    expect(btn.getAttribute('type')).toBe('button');
    await userEvent.click(btn);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('applies variants and sizes', () => {
    render(
      <>
        <Button variant="primary" size="lg">
          A
        </Button>
        <Button variant="stop">B</Button>
      </>,
    );
    expect(screen.getByRole('button', { name: 'A' }).className).toMatch(
      /bg-accent.*text-accent-fg|text-accent-fg.*bg-accent/,
    );
    expect(screen.getByRole('button', { name: 'A' }).className).toContain('h-10');
    expect(screen.getByRole('button', { name: 'B' }).className).toContain('bg-danger');
  });

  it('disabled buttons do not fire', async () => {
    const onClick = vi.fn();
    render(
      <Button disabled onClick={onClick}>
        Nope
      </Button>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Nope' }));
    expect(onClick).not.toHaveBeenCalled();
  });

  it('asChild renders the child element with button styles', () => {
    render(
      <Button asChild variant="ghost">
        <a href="/x">Link</a>
      </Button>,
    );
    const link = screen.getByRole('link', { name: 'Link' });
    expect(link.className).toContain('rounded-ctl');
    expect(link.hasAttribute('type')).toBe(false);
  });

  it('IconButton uses its label as the accessible name', () => {
    render(<IconButton label="Add task" icon={<Plus />} />);
    expect(screen.getByRole('button', { name: 'Add task' })).toBeTruthy();
  });
});

describe('Chips', () => {
  it('StatusChip has a label for every status', () => {
    const statuses = Object.keys(STATUS_META) as TaskStatus[];
    render(
      <>
        {statuses.map((s) => (
          <StatusChip key={s} status={s} />
        ))}
      </>,
    );
    for (const s of statuses) expect(screen.getByText(STATUS_META[s].label)).toBeTruthy();
    expect(screen.getByText('Needs approval').className).toContain('text-warn-ink');
    expect(screen.getByText('Failed').className).toContain('text-bad-ink');
    expect(screen.getByText('Running').className).toContain('orq-chip-run');
  });

  it('PermissionChip shows level and a hint', () => {
    render(<PermissionChip level="autonomous" />);
    const chip = screen.getByText('Autonomous');
    expect(chip.getAttribute('title')).toMatch(/on its own/);
    expect(chip.className).toContain('text-pink-ink');
  });

  it('Chip tones', () => {
    render(<Chip tone="pro">Pro</Chip>);
    expect(screen.getByText('Pro').className).toContain('border-dashed');
  });

  it('FilterChip toggles aria-pressed and can be removed', async () => {
    const onRemove = vi.fn();
    function Demo() {
      const [on, setOn] = useState(false);
      return (
        <FilterChip selected={on} onSelectedChange={setOn} onRemove={onRemove}>
          Failed
        </FilterChip>
      );
    }
    render(<Demo />);
    const chip = screen.getByRole('button', { name: 'Failed' });
    expect(chip.getAttribute('aria-pressed')).toBe('false');
    await userEvent.click(chip);
    expect(chip.getAttribute('aria-pressed')).toBe('true');
    await userEvent.click(screen.getByRole('button', { name: 'Remove filter Failed' }));
    expect(onRemove).toHaveBeenCalledOnce();
  });
});

describe('Toggle', () => {
  it('is a switch that toggles with click and Space', async () => {
    const onChange = vi.fn();
    render(<Toggle aria-label="Auto-approve" onCheckedChange={onChange} />);
    const sw = screen.getByRole('switch', { name: 'Auto-approve' });
    expect(sw.getAttribute('aria-checked')).toBe('false');
    await userEvent.click(sw);
    expect(sw.getAttribute('aria-checked')).toBe('true');
    sw.focus();
    await userEvent.keyboard(' ');
    expect(sw.getAttribute('aria-checked')).toBe('false');
    expect(onChange).toHaveBeenCalledTimes(2);
  });
});

describe('Tabs, ViewTabs, Segmented', () => {
  it('Tabs move with the arrow keys', async () => {
    render(
      <Tabs defaultValue="a">
        <TabsList aria-label="Sections">
          <TabsTrigger value="a">Overview</TabsTrigger>
          <TabsTrigger value="b">Tools</TabsTrigger>
        </TabsList>
        <TabsContent value="a">A content</TabsContent>
        <TabsContent value="b">B content</TabsContent>
      </Tabs>,
    );
    screen.getByRole('tab', { name: 'Overview' }).focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'Tools' }).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('tabpanel').textContent).toBe('B content');
  });

  it('ViewTabs renders views and tools', async () => {
    const onValueChange = vi.fn();
    render(
      <ViewTabs
        aria-label="Views"
        defaultValue="list"
        onValueChange={onValueChange}
        views={[
          { value: 'list', label: 'List' },
          { value: 'board', label: 'Board' },
        ]}
        tools={<button>Filter</button>}
      >
        <TabsContent value="list">List view</TabsContent>
        <TabsContent value="board">Board view</TabsContent>
      </ViewTabs>,
    );
    expect(screen.getByRole('tablist', { name: 'Views' })).toBeTruthy();
    await userEvent.click(screen.getByRole('tab', { name: 'Board' }));
    expect(onValueChange).toHaveBeenCalledWith('board');
    // every tab controls a panel that exists (axe aria-valid-attr-value)
    const active = screen.getByRole('tab', { selected: true });
    expect(document.getElementById(active.getAttribute('aria-controls') ?? '')?.textContent).toBe(
      'Board view',
    );
    expect(screen.getByRole('button', { name: 'Filter' })).toBeTruthy();
  });

  it('Segmented keeps one option selected', async () => {
    function Demo() {
      const [v, setV] = useState<'today' | 'week'>('today');
      return (
        <Segmented
          aria-label="Range"
          value={v}
          onValueChange={setV}
          options={[
            { value: 'today', label: 'Today' },
            { value: 'week', label: 'Week' },
          ]}
        />
      );
    }
    render(<Demo />);
    const today = screen.getByRole('radio', { name: 'Today' });
    await userEvent.click(today); // clicking the active one must not clear it
    expect(today.getAttribute('aria-checked')).toBe('true');
    await userEvent.click(screen.getByRole('radio', { name: 'Week' }));
    expect(screen.getByRole('radio', { name: 'Week' }).getAttribute('aria-checked')).toBe('true');
    expect(today.getAttribute('aria-checked')).toBe('false');
  });
});

describe('Forms', () => {
  it('Field wires label, hint and error to the control', () => {
    render(
      <>
        <Field label="Name" hint="Shown in the sidebar">
          {(ids) => <Input {...ids} />}
        </Field>
        <Field label="Folder" error="Protected path">
          {(ids) => <Input {...ids} />}
        </Field>
      </>,
    );
    const name = screen.getByRole('textbox', { name: 'Name' });
    expect(document.getElementById(name.getAttribute('aria-describedby') ?? '')?.textContent).toBe(
      'Shown in the sidebar',
    );
    const folder = screen.getByRole('textbox', { name: 'Folder' });
    expect(folder.getAttribute('aria-invalid')).toBe('true');
    expect(
      document.getElementById(folder.getAttribute('aria-describedby') ?? '')?.textContent,
    ).toBe('Protected path');
  });

  it('Combobox: open, search, pick with the keyboard', async () => {
    const onValueChange = vi.fn();
    render(
      <Combobox
        aria-label="Agent"
        value={null}
        onValueChange={onValueChange}
        options={[
          { value: 'dev', label: 'Dev Assistant' },
          { value: 'tester', label: 'Tester' },
        ]}
      />,
    );
    const user = userEvent.setup();
    await user.click(screen.getByRole('combobox', { name: 'Agent' }));
    await user.keyboard('test');
    expect(screen.queryByText('Dev Assistant')).toBeNull();
    await user.keyboard('{Enter}');
    expect(onValueChange).toHaveBeenCalledWith('tester');
  });
});

describe('Data display', () => {
  it('Avatar shows initials and a stable color', () => {
    expect(initialsOf('Dev Assistant')).toBe('DA');
    expect(initialsOf('Tester')).toBe('T');
    expect(initialsOf('  ')).toBe('?');
    expect(avatarColor('Tester')).toBe(avatarColor('Tester'));
    render(<Avatar name="Code Reviewer" />);
    expect(screen.getByText('CR')).toBeTruthy();
    expect(screen.getByText('Code Reviewer').className).toContain('sr-only');
  });

  it('AvatarStack shows max avatars then +N', () => {
    render(
      <AvatarStack people={['A', 'B', 'C', 'D', 'E', 'F'].map((name) => ({ name }))} max={4} />,
    );
    expect(screen.getByRole('group').getAttribute('aria-label')).toBe('A, B, C, D, E, F');
    expect(screen.getByText('+2')).toBeTruthy();
  });

  it('KpiCard shows title, value, caption with trend color', () => {
    render(<KpiCard title="Failed" value="9" caption="+3 vs last week" trend="bad" />);
    expect(screen.getByRole('heading', { name: 'Failed' })).toBeTruthy();
    expect(screen.getByText('9')).toBeTruthy();
    expect(screen.getByText('+3 vs last week').className).toContain('text-bad-ink');
  });

  it('PageHeader: h1, status line, actions', () => {
    render(
      <PageHeader
        icon={<Plus />}
        title="Tasks"
        status="3 need you"
        live
        actions={<button>New</button>}
      />,
    );
    expect(screen.getByRole('heading', { level: 1, name: 'Tasks' })).toBeTruthy();
    expect(screen.getByText('3 need you')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'New' })).toBeTruthy();
  });

  it('EmptyState explains and offers actions', () => {
    render(
      <EmptyState
        icon={<Plus />}
        title="No workspaces"
        description="Add a folder"
        actions={<button>Add</button>}
      />,
    );
    expect(screen.getByRole('heading', { name: 'No workspaces' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Add' })).toBeTruthy();
  });

  it('Progress exposes its value; Stepper marks the current step', () => {
    render(
      <>
        <Progress label="Upload" value={42} showValue />
        <Stepper
          current={1}
          steps={[{ label: 'Connect' }, { label: 'Template' }, { label: 'Folder' }]}
        />
        <Kbd>Ctrl</Kbd>
      </>,
    );
    const bar = screen.getByRole('progressbar', { name: 'Upload' });
    expect(bar.getAttribute('aria-valuenow')).toBe('42');
    expect(screen.getByText('42%')).toBeTruthy();
    const steps = screen.getAllByRole('listitem');
    expect(steps[0]?.dataset.state).toBe('done');
    expect(steps[1]?.getAttribute('aria-current')).toBe('step');
    expect(steps[2]?.dataset.state).toBe('todo');
  });
});

describe('Overlays', () => {
  it('Dialog opens, traps focus, closes on Esc and returns focus', async () => {
    render(
      <Dialog>
        <DialogTrigger asChild>
          <Button>Delete agent</Button>
        </DialogTrigger>
        <DialogContent
          title="Delete agent?"
          description="This removes its runs."
          footer={<Button>Confirm</Button>}
        />
      </Dialog>,
    );
    const user = userEvent.setup();
    const trigger = screen.getByRole('button', { name: 'Delete agent' });
    await user.click(trigger);
    const dialog = screen.getByRole('dialog', { name: 'Delete agent?' });
    expect(within(dialog).getByText('This removes its runs.')).toBeTruthy();
    expect(dialog.contains(document.activeElement)).toBe(true);
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('Sheet opens as a dialog with a close button', async () => {
    render(
      <Sheet>
        <SheetTrigger asChild>
          <Button>Details</Button>
        </SheetTrigger>
        <SheetContent title="Approval details">Body</SheetContent>
      </Sheet>,
    );
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Details' }));
    expect(screen.getByRole('dialog', { name: 'Approval details' })).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('CommandPalette filters and runs the selected command with Enter', async () => {
    const newTask = vi.fn();
    const settings = vi.fn();
    function Demo() {
      const [open, setOpen] = useState(true);
      return (
        <CommandPalette
          open={open}
          onOpenChange={setOpen}
          items={[
            { id: 'new-task', group: 'Actions', label: 'New task', onSelect: newTask },
            {
              id: 'settings',
              group: 'Go to',
              label: 'Settings',
              keywords: ['preferences'],
              onSelect: settings,
            },
          ]}
        />
      );
    }
    render(<Demo />);
    const user = userEvent.setup();
    expect(screen.getByRole('dialog', { name: 'Command palette' })).toBeTruthy();
    await user.keyboard('prefer');
    expect(screen.queryByText('New task')).toBeNull();
    await user.keyboard('{Enter}');
    expect(settings).toHaveBeenCalledOnce();
    expect(newTask).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('Skeleton', () => {
  it('is hidden from assistive tech and takes size classes', () => {
    const { container } = render(<Skeleton className="h-4 w-32" />);
    const el = container.querySelector('[data-slot="skeleton"]');
    expect(el?.getAttribute('aria-hidden')).toBe('true');
    expect(el?.classList.contains('h-4') && el.classList.contains('w-32')).toBe(true);
    expect(el?.classList.contains('animate-pulse')).toBe(true);
  });
});

describe('DropdownMenu & Popover', () => {
  it('DropdownMenu radio items pick a value from the keyboard', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <DropdownMenu>
        <DropdownMenuTrigger>Workspace</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuRadioGroup value="all" onValueChange={onChange}>
            <DropdownMenuRadioItem value="all">All workspaces</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="saas">SaaS</DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>,
    );
    await user.click(screen.getByRole('button', { name: 'Workspace' }));
    const menu = await screen.findByRole('menu');
    expect(
      within(menu)
        .getByRole('menuitemradio', { name: 'All workspaces' })
        .getAttribute('aria-checked'),
    ).toBe('true');
    await user.click(within(menu).getByRole('menuitemradio', { name: 'SaaS' }));
    expect(onChange).toHaveBeenCalledWith('saas');
  });

  it('Popover opens from its trigger and closes on Escape', async () => {
    const user = userEvent.setup();
    render(
      <Popover>
        <PopoverTrigger>Bell</PopoverTrigger>
        <PopoverContent aria-label="Notifications">Nothing new</PopoverContent>
      </Popover>,
    );
    await user.click(screen.getByRole('button', { name: 'Bell' }));
    expect(await screen.findByText('Nothing new')).toBeTruthy();
    await user.keyboard('{Escape}');
    expect(screen.queryByText('Nothing new')).toBeNull();
  });
});

describe('Textarea', () => {
  it('uses the inner radius, never pill corners', () => {
    render(<Textarea aria-label="Prompt" />);
    const el = screen.getByRole('textbox', { name: 'Prompt' });
    expect(el.classList.contains('rounded-in')).toBe(true);
    expect(el.classList.contains('rounded-ctl')).toBe(false);
  });
});
