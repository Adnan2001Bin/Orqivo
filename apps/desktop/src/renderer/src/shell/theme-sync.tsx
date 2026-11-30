// Theme persistence: localStorage stays the boot cache (applied before first paint in main.tsx);
// the settings store behind OrqivoClient is the source of truth (Settings › Appearance).
import type { OrqivoClient } from '@orqivo/shared';
import {
  createLocalThemeStore,
  normalizeTheme,
  useTheme,
  type ThemeSettings,
  type ThemeStore,
} from '@orqivo/ui';
import { useEffect, useRef } from 'react';
import { useClient, useSettings } from '@/client';

/** Saves to localStorage (instant, sync) and to the client's settings (durable). */
export function createClientThemeStore(
  client: OrqivoClient,
  local = createLocalThemeStore(),
): ThemeStore {
  return {
    load: () => local.load(),
    save(settings) {
      local.save(settings);
      client.saveSettings({ theme: settings }).catch(() => {
        // the theme still applies locally; the next change retries
      });
    },
  };
}

export const sameTheme = (a: ThemeSettings, b: ThemeSettings) =>
  (Object.keys(a) as (keyof ThemeSettings)[]).every((k) => a[k] === b[k]);

/**
 * Reconcile once, when settings arrive. The theme on screen came from the local cache, so if there
 * was one it wins and is written to settings. With no cache (new device, cleared storage) the
 * theme saved in settings is adopted.
 */
export function ThemeSync({ hadLocalTheme }: { hadLocalTheme: boolean }) {
  const client = useClient();
  const { data } = useSettings();
  const { settings, setSettings } = useTheme();
  const done = useRef(false);
  useEffect(() => {
    if (!data || done.current) return;
    done.current = true;
    const saved = normalizeTheme(data.theme);
    if (sameTheme(saved, settings)) return;
    if (hadLocalTheme) client.saveSettings({ theme: settings }).catch(() => {});
    else setSettings(saved);
  }, [data, settings, setSettings, client, hadLocalTheme]);
  return null;
}
