import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import {
  DEFAULT_THEME,
  normalizeTheme,
  resolveTheme,
  themeAttributes,
  themeStyleVars,
  type ResolvedTheme,
  type ThemeSettings,
} from './presets';

/** Where theme settings are saved. localStorage now; the settings store behind OrqivoClient from C04 on. */
export interface ThemeStore {
  load(): Partial<ThemeSettings> | null;
  save(settings: ThemeSettings): void;
}

export const THEME_STORAGE_KEY = 'orqivo.theme';

/** Persists to localStorage. Never throws: blocked or corrupt storage falls back to defaults. */
export function createLocalThemeStore(key = THEME_STORAGE_KEY): ThemeStore {
  return {
    load() {
      try {
        const raw = globalThis.localStorage?.getItem(key);
        return raw ? (JSON.parse(raw) as Partial<ThemeSettings>) : null;
      } catch {
        return null;
      }
    },
    save(settings) {
      try {
        globalThis.localStorage?.setItem(key, JSON.stringify(settings));
      } catch {
        // storage full or blocked: the theme still applies for this session
      }
    },
  };
}

const DARK_QUERY = '(prefers-color-scheme: dark)';

function subscribeSystem(onChange: () => void): () => void {
  const mq = globalThis.matchMedia?.(DARK_QUERY);
  if (!mq) return () => {};
  mq.addEventListener('change', onChange);
  return () => mq.removeEventListener('change', onChange);
}
/** Dark when the OS says so; dark too when it can't tell (jsdom, very old engines). */
function systemPrefersDark(): boolean {
  return globalThis.matchMedia?.(DARK_QUERY).matches ?? true;
}

/** Put a resolved theme on an element (normally <html>). Also used before React mounts, to avoid a flash. */
export function applyTheme(el: HTMLElement, theme: ResolvedTheme): void {
  for (const [name, value] of Object.entries(themeAttributes(theme))) {
    if (value === null) el.removeAttribute(name);
    else el.setAttribute(name, value);
  }
  for (const [name, value] of Object.entries(themeStyleVars(theme))) {
    el.style.setProperty(name, value);
  }
}

export interface ThemeContextValue {
  settings: ThemeSettings;
  resolved: ResolvedTheme;
  setSettings: (patch: Partial<ThemeSettings>) => void;
  resetSettings: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export interface ThemeProviderProps {
  children: ReactNode;
  /** Defaults to localStorage. */
  store?: ThemeStore;
  /** Element that gets the attributes. Defaults to document.documentElement. */
  target?: HTMLElement | null;
}

export function ThemeProvider({ children, store, target }: ThemeProviderProps) {
  const [themeStore] = useState(() => store ?? createLocalThemeStore());
  const [settings, setState] = useState<ThemeSettings>(() => normalizeTheme(themeStore.load()));
  const prefersDark = useSyncExternalStore(subscribeSystem, systemPrefersDark, () => true);
  const resolved = useMemo(() => resolveTheme(settings, prefersDark), [settings, prefersDark]);

  useLayoutEffect(() => {
    const el = target ?? globalThis.document?.documentElement;
    if (el) applyTheme(el, resolved);
  }, [resolved, target]);

  const setSettings = useCallback(
    (patch: Partial<ThemeSettings>) => {
      setState((prev) => {
        const next = normalizeTheme({ ...prev, ...patch });
        themeStore.save(next);
        return next;
      });
    },
    [themeStore],
  );
  const resetSettings = useCallback(() => {
    themeStore.save(DEFAULT_THEME);
    setState(DEFAULT_THEME);
  }, [themeStore]);

  const value = useMemo(
    () => ({ settings, resolved, setSettings, resetSettings }),
    [settings, resolved, setSettings, resetSettings],
  );
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside <ThemeProvider>');
  return ctx;
}
