import { describe, expect, it } from 'vitest';
import {
  contrastRatio,
  cssColorToHex,
  isGreenHue,
  isHexColor,
  parseHex,
  readableTextOn,
} from './color';
import {
  ACCENTS,
  DEFAULT_THEME,
  normalizeTheme,
  resolveTheme,
  themeAttributes,
  themeStyleVars,
  type ThemeSettings,
} from './presets';

describe('color helpers', () => {
  it('parses short and long hex', () => {
    expect(parseHex('#3ddc84')).toEqual({ r: 61, g: 220, b: 132 });
    expect(parseHex('fff')).toEqual({ r: 255, g: 255, b: 255 });
    expect(isHexColor('#e11d48')).toBe(true);
    expect(isHexColor('red')).toBe(false);
    expect(() => parseHex('rgb(0,0,0)')).toThrow();
  });

  it('picks readable text on each accent (matches the architecture page)', () => {
    expect(readableTextOn('#3ddc84')).toBe('#0b0d12'); // neon: dark text
    expect(readableTextOn('#c6f432')).toBe('#0b0d12'); // lime: dark text
    expect(readableTextOn('#ededed')).toBe('#0b0d12'); // graphite (dark mode)
    expect(readableTextOn('#16a34a')).toBe('#ffffff'); // forest: white text
    expect(readableTextOn('#7c5cff')).toBe('#ffffff'); // violet
    expect(readableTextOn('#18181b')).toBe('#ffffff'); // graphite (light mode)
  });

  it('detects green accents (one green in the app)', () => {
    for (const id of ['neon', 'forest', 'mint'] as const) {
      expect(isGreenHue(ACCENTS[id].color as string), id).toBe(true);
    }
    // lime is yellow-leaning (hue 74°, the page's cut-off is 75°), so OK keeps its own green
    for (const id of ['lime', 'ember', 'violet', 'blue'] as const) {
      expect(isGreenHue(ACCENTS[id].color as string), id).toBe(false);
    }
    expect(isGreenHue('#ededed')).toBe(false); // grey has no hue
  });

  it('converts computed CSS colors to hex without a canvas', () => {
    expect(cssColorToHex('rgb(20, 25, 34)')).toBe('#141922');
    expect(cssColorToHex('rgba(255, 90, 31, 0.5)')).toBe('#ff5a1f');
    expect(cssColorToHex('color(srgb 1 0.5 0)')).toBe('#ff8000');
    expect(cssColorToHex('#3DDC84')).toBe('#3ddc84');
    expect(cssColorToHex('oklab(1 0 0)')).toBe('#ffffff');
    expect(cssColorToHex('oklab(0 0 0)')).toBe('#000000');
    expect(cssColorToHex('oklab(0.627955 0.224863 0.125846)')).toBe('#ff0000');
    expect(cssColorToHex('hsl(0 0% 0%)')).toBeNull();
  });

  it('computes WCAG contrast', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 0);
    expect(contrastRatio('#ffffff', '#ffffff')).toBe(1);
  });
});

describe('resolveTheme', () => {
  it('defaults = the confirmed Theme decisions: Phoenix, follow system, neon, everything from style', () => {
    expect(DEFAULT_THEME).toEqual({
      skin: 'phoenix',
      mode: 'system',
      accent: 'neon',
      font: 'auto',
      radius: 'auto',
      effects: 'auto',
      headingCase: 'auto',
    });
    expect(resolveTheme(DEFAULT_THEME, true)).toMatchObject({
      skin: 'phoenix',
      mode: 'dark',
      accent: '#3ddc84',
      accentFg: '#0b0d12',
      accentIsGreen: true,
      font: 'wide',
      radius: 'pill',
      effects: 'glow',
      headingCase: 'upper',
    });
  });

  it('“From style” follows the style; Classic → Inter, soft, flat, sentence', () => {
    expect(resolveTheme({ ...DEFAULT_THEME, skin: 'classic' }, true)).toMatchObject({
      font: 'inter',
      radius: 'soft',
      effects: 'flat',
      headingCase: 'sentence',
    });
  });

  it('an override replaces one part and keeps the rest from the style', () => {
    const t = resolveTheme({ ...DEFAULT_THEME, radius: 'sharp', font: 'grotesk' }, true);
    expect(t).toMatchObject({
      radius: 'sharp',
      font: 'grotesk',
      effects: 'glow',
      headingCase: 'upper',
    });
  });

  it('follows the system for mode, unless a mode is chosen', () => {
    expect(resolveTheme(DEFAULT_THEME, false).mode).toBe('light');
    expect(resolveTheme({ ...DEFAULT_THEME, mode: 'dark' }, false).mode).toBe('dark');
    expect(resolveTheme({ ...DEFAULT_THEME, mode: 'light' }, true).mode).toBe('light');
  });

  it('graphite flips with the mode', () => {
    const s: ThemeSettings = { ...DEFAULT_THEME, accent: 'graphite' };
    expect(resolveTheme(s, true)).toMatchObject({
      accent: '#ededed',
      accentFg: '#0b0d12',
      accentIsGreen: false,
    });
    expect(resolveTheme(s, false)).toMatchObject({ accent: '#18181b', accentFg: '#ffffff' });
  });

  it('accepts a custom hex accent', () => {
    expect(resolveTheme({ ...DEFAULT_THEME, accent: '#E11D48' }, true)).toMatchObject({
      accent: '#e11d48',
      accentFg: '#ffffff',
      accentIsGreen: false,
    });
  });
});

describe('normalizeTheme', () => {
  it('drops unknown values so a corrupt save never breaks the app', () => {
    expect(normalizeTheme(null)).toEqual(DEFAULT_THEME);
    expect(
      normalizeTheme({
        skin: 'neon-pink',
        mode: 'dim',
        accent: 'not-a-color',
        radius: 42,
        extra: 1,
      } as never),
    ).toEqual(DEFAULT_THEME);
    expect(normalizeTheme({ skin: 'classic', accent: '#123456' })).toMatchObject({
      skin: 'classic',
      accent: '#123456',
    });
  });
});

describe('themeAttributes', () => {
  it('sets every data-* attribute tokens.css keys off', () => {
    const t = resolveTheme(DEFAULT_THEME, true);
    expect(themeAttributes(t)).toEqual({
      'data-skin': 'phoenix',
      'data-theme': 'dark',
      'data-font': 'wide',
      'data-radius': 'pill',
      'data-fx': 'glow',
      'data-case': 'upper',
      'data-accent-hue': 'green',
    });
    expect(themeStyleVars(t)).toEqual({ '--orq-accent': '#3ddc84', '--orq-accent-fg': '#0b0d12' });
  });

  it('removes data-accent-hue for a non-green accent', () => {
    const t = resolveTheme({ ...DEFAULT_THEME, accent: 'violet' }, true);
    expect(themeAttributes(t)['data-accent-hue']).toBeNull();
  });
});
