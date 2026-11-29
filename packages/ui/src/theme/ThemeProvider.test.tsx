// @vitest-environment jsdom
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_THEME, type ThemeSettings } from './presets';
import { ThemePanel } from './ThemePanel';
import { createLocalThemeStore, ThemeProvider, useTheme, type ThemeStore } from './ThemeProvider';

function memoryStore(initial: Partial<ThemeSettings> | null = null) {
  let saved = initial;
  return {
    load: () => saved,
    save: vi.fn((s: ThemeSettings) => {
      saved = s;
    }),
    get saved() {
      return saved;
    },
  } satisfies ThemeStore & { saved: unknown };
}

/** matchMedia stub whose “system” mode the test can flip. */
function mockSystem(dark: boolean) {
  const listeners = new Set<() => void>();
  const mq = {
    get matches() {
      return dark;
    },
    addEventListener: (_: string, l: () => void) => listeners.add(l),
    removeEventListener: (_: string, l: () => void) => listeners.delete(l),
  };
  vi.stubGlobal('matchMedia', () => mq);
  return {
    set(next: boolean) {
      dark = next;
      listeners.forEach((l) => l());
    },
  };
}

const html = () => document.documentElement;

function Probe() {
  const { settings, setSettings, resetSettings } = useTheme();
  return (
    <div>
      <span data-testid="skin">{settings.skin}</span>
      <button onClick={() => setSettings({ skin: 'classic' })}>classic</button>
      <button onClick={() => setSettings({ accent: 'violet', radius: 'sharp' })}>violet</button>
      <button onClick={resetSettings}>reset</button>
    </div>
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
  for (const a of [...html().attributes])
    if (a.name.startsWith('data-')) html().removeAttribute(a.name);
  html().removeAttribute('style');
  localStorage.clear();
});

describe('ThemeProvider', () => {
  it('puts the default theme on <html> (Phoenix, system dark, neon)', () => {
    mockSystem(true);
    render(
      <ThemeProvider store={memoryStore()}>
        <Probe />
      </ThemeProvider>,
    );
    expect(html().dataset).toMatchObject({
      skin: 'phoenix',
      theme: 'dark',
      font: 'wide',
      radius: 'pill',
      fx: 'glow',
      case: 'upper',
      accentHue: 'green',
    });
    expect(html().style.getPropertyValue('--orq-accent')).toBe('#3ddc84');
    expect(html().style.getPropertyValue('--orq-accent-fg')).toBe('#0b0d12');
  });

  it('restyles live and persists every change', async () => {
    mockSystem(true);
    const store = memoryStore();
    render(
      <ThemeProvider store={store}>
        <Probe />
      </ThemeProvider>,
    );
    await userEvent.click(screen.getByText('classic'));
    expect(html().dataset).toMatchObject({
      skin: 'classic',
      font: 'inter',
      radius: 'soft',
      fx: 'flat',
      case: 'sentence',
    });
    await userEvent.click(screen.getByText('violet'));
    expect(html().dataset.radius).toBe('sharp');
    expect(html().dataset.accentHue).toBeUndefined();
    expect(html().style.getPropertyValue('--orq-accent')).toBe('#7c5cff');
    expect(store.saved).toMatchObject({ skin: 'classic', accent: 'violet', radius: 'sharp' });
  });

  it('loads saved settings and resets to defaults', async () => {
    mockSystem(true);
    const store = memoryStore({ skin: 'classic', mode: 'light' });
    render(
      <ThemeProvider store={store}>
        <Probe />
      </ThemeProvider>,
    );
    expect(html().dataset).toMatchObject({ skin: 'classic', theme: 'light' });
    await userEvent.click(screen.getByText('reset'));
    expect(html().dataset).toMatchObject({ skin: 'phoenix', theme: 'dark' });
    expect(store.saved).toEqual(DEFAULT_THEME);
  });

  it('follows the system when it switches between dark and light', () => {
    const system = mockSystem(true);
    render(
      <ThemeProvider store={memoryStore()}>
        <Probe />
      </ThemeProvider>,
    );
    expect(html().dataset.theme).toBe('dark');
    act(() => system.set(false));
    expect(html().dataset.theme).toBe('light');
  });

  it('localStorage store survives corrupt data', () => {
    localStorage.setItem('orqivo.theme', '{not json');
    expect(createLocalThemeStore().load()).toBeNull();
    createLocalThemeStore().save({ ...DEFAULT_THEME, skin: 'classic' });
    expect(createLocalThemeStore().load()).toMatchObject({ skin: 'classic' });
  });

  it('useTheme outside the provider throws a clear error', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<Probe />)).toThrow(/inside <ThemeProvider>/);
  });
});

describe('ThemePanel', () => {
  it('switches style, mode, accent and overrides from the panel', async () => {
    mockSystem(true);
    const store = memoryStore();
    render(
      <ThemeProvider store={store}>
        <ThemePanel />
      </ThemeProvider>,
    );
    const user = userEvent.setup();
    await user.click(screen.getByRole('radio', { name: 'Classic' }));
    await user.click(screen.getByRole('radio', { name: 'Light' }));
    await user.click(screen.getByRole('radio', { name: 'Ember orange' }));
    await user.click(screen.getByRole('radio', { name: 'Sharp' }));
    expect(html().dataset).toMatchObject({ skin: 'classic', theme: 'light', radius: 'sharp' });
    expect(html().style.getPropertyValue('--orq-accent')).toBe('#ff5a1f');
    expect(screen.getByRole('radio', { name: 'Ember orange' })).toHaveProperty(
      'ariaChecked',
      'true',
    );

    await user.type(screen.getByRole('textbox', { name: 'Custom accent (hex)' }), '#e11d48');
    await user.click(screen.getByRole('button', { name: 'Use' }));
    expect(store.saved).toMatchObject({ accent: '#e11d48' });

    await user.click(screen.getByRole('button', { name: /Reset to defaults/ }));
    expect(store.saved).toEqual(DEFAULT_THEME);
  });
});
