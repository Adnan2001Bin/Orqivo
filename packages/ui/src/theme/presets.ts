// Theme presets: styles (skins), accents and the resolver that turns saved settings into the
// attributes on <html>. Ported from docs/assets/data.js (ORQ.SKINS, Theme decisions) and app.js (ACCENTS).
import { isGreenHue, isHexColor, readableTextOn } from './color';

export type Skin = 'phoenix' | 'classic';
export type ColorMode = 'dark' | 'light';
export type ModeSetting = 'system' | ColorMode;
export type DisplayFont = 'wide' | 'grotesk' | 'inter';
export type Radius = 'pill' | 'soft' | 'sharp';
export type Effects = 'glow' | 'flat';
export type HeadingCase = 'upper' | 'sentence';
export type AccentId =
  'neon' | 'forest' | 'mint' | 'lime' | 'ember' | 'violet' | 'blue' | 'graphite';
/** `'auto'` = “From style”: the style's own default for that part. */
export type FromStyle = 'auto';

export interface SkinDefaults {
  font: DisplayFont;
  radius: Radius;
  effects: Effects;
  headingCase: HeadingCase;
}

/** What each style sets. Every part set to “From style” takes its value here (ORQ.SKINS). */
export const SKINS: Record<Skin, SkinDefaults & { label: string; description: string }> = {
  phoenix: {
    label: 'Phoenix',
    description:
      'Charcoal surfaces, accent glow on active things, wide uppercase display type, pill controls.',
    font: 'wide',
    radius: 'pill',
    effects: 'glow',
    headingCase: 'upper',
  },
  classic: {
    label: 'Classic',
    description: 'Cool slate surfaces, Inter everywhere, soft corners, no glow.',
    font: 'inter',
    radius: 'soft',
    effects: 'flat',
    headingCase: 'sentence',
  },
};

export interface AccentPreset {
  label: string;
  /** Graphite flips with the mode: near-white in dark, near-black in light. */
  color: string | Record<ColorMode, string>;
}

export const ACCENTS: Record<AccentId, AccentPreset> = {
  neon: { label: 'Neon green', color: '#3ddc84' },
  forest: { label: 'Forest green', color: '#16a34a' },
  mint: { label: 'Mint green', color: '#10b981' },
  lime: { label: 'Lime green', color: '#c6f432' },
  ember: { label: 'Ember orange', color: '#ff5a1f' },
  violet: { label: 'Violet', color: '#7c5cff' },
  blue: { label: 'Electric blue', color: '#3b82f6' },
  graphite: { label: 'Graphite', color: { dark: '#ededed', light: '#18181b' } },
};

export const ACCENT_IDS = Object.keys(ACCENTS) as AccentId[];

/** Saved theme settings (Settings › Appearance). Defaults = the owner's confirmed Theme decisions. */
export interface ThemeSettings {
  skin: Skin;
  mode: ModeSetting;
  /** A preset id, or a custom `#rrggbb` color. */
  accent: AccentId | (string & {});
  font: DisplayFont | FromStyle;
  radius: Radius | FromStyle;
  effects: Effects | FromStyle;
  headingCase: HeadingCase | FromStyle;
}

export const DEFAULT_THEME: ThemeSettings = {
  skin: 'phoenix',
  mode: 'system',
  accent: 'neon',
  font: 'auto',
  radius: 'auto',
  effects: 'auto',
  headingCase: 'auto',
};

export interface ResolvedTheme extends SkinDefaults {
  skin: Skin;
  mode: ColorMode;
  accent: string;
  accentFg: string;
  accentIsGreen: boolean;
}

function isAccentId(value: string): value is AccentId {
  return value in ACCENTS;
}

/** The accent's hex for this mode. Unknown ids and invalid custom colors fall back to neon. */
export function accentColor(accent: string, mode: ColorMode): string {
  if (isAccentId(accent)) {
    const c = ACCENTS[accent].color;
    return typeof c === 'string' ? c : c[mode];
  }
  return isHexColor(accent) ? accent.trim().toLowerCase() : (ACCENTS.neon.color as string);
}

/** Drop unknown keys and invalid values so a corrupt saved value never breaks the app. */
export function normalizeTheme(
  input: Partial<Record<keyof ThemeSettings, unknown>> | null | undefined,
): ThemeSettings {
  const pick = <K extends keyof ThemeSettings>(
    key: K,
    allowed: readonly string[],
  ): ThemeSettings[K] => {
    const v = input?.[key];
    return (
      typeof v === 'string' && allowed.includes(v) ? v : DEFAULT_THEME[key]
    ) as ThemeSettings[K];
  };
  const accent = input?.accent;
  return {
    skin: pick('skin', Object.keys(SKINS)),
    mode: pick('mode', ['system', 'dark', 'light']),
    accent:
      typeof accent === 'string' && (isAccentId(accent) || isHexColor(accent))
        ? accent
        : DEFAULT_THEME.accent,
    font: pick('font', ['auto', 'wide', 'grotesk', 'inter']),
    radius: pick('radius', ['auto', 'pill', 'soft', 'sharp']),
    effects: pick('effects', ['auto', 'glow', 'flat']),
    headingCase: pick('headingCase', ['auto', 'upper', 'sentence']),
  };
}

/** Turn settings into concrete values: “From style” → the style's default, system → dark/light. */
export function resolveTheme(settings: ThemeSettings, systemPrefersDark: boolean): ResolvedTheme {
  const s = SKINS[settings.skin] ?? SKINS.phoenix;
  const mode: ColorMode =
    settings.mode === 'system' ? (systemPrefersDark ? 'dark' : 'light') : settings.mode;
  const accent = accentColor(settings.accent, mode);
  return {
    skin: settings.skin,
    mode,
    accent,
    accentFg: readableTextOn(accent),
    accentIsGreen: isGreenHue(accent),
    font: settings.font === 'auto' ? s.font : settings.font,
    radius: settings.radius === 'auto' ? s.radius : settings.radius,
    effects: settings.effects === 'auto' ? s.effects : settings.effects,
    headingCase: settings.headingCase === 'auto' ? s.headingCase : settings.headingCase,
  };
}

/** The attributes ThemeProvider puts on <html>. tokens.css keys every value off these. */
export function themeAttributes(t: ResolvedTheme): Record<string, string | null> {
  return {
    'data-skin': t.skin,
    'data-theme': t.mode,
    'data-font': t.font,
    'data-radius': t.radius,
    'data-fx': t.effects,
    'data-case': t.headingCase,
    'data-accent-hue': t.accentIsGreen ? 'green' : null,
  };
}

/** Inline custom properties ThemeProvider sets on <html> (the accent is the only free-form color). */
export function themeStyleVars(t: ResolvedTheme): Record<string, string> {
  return { '--orq-accent': t.accent, '--orq-accent-fg': t.accentFg };
}
