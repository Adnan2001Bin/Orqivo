// Color helpers for the theme engine. Pure functions (no DOM), so they run in tests and in Electron alike.
// Ported from the architecture page (docs/assets/app.js: fgFor, isGreen).

export interface Rgb {
  r: number;
  g: number;
  b: number;
}

const HEX = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i;

/** True for `#rgb` / `#rrggbb` (with or without `#`). Custom accents must be hex. */
export function isHexColor(value: string): boolean {
  return HEX.test(value.trim());
}

/** Parse `#rgb` / `#rrggbb` into 0–255 channels. Throws on anything else. */
export function parseHex(value: string): Rgb {
  const m = HEX.exec(value.trim());
  if (!m?.[1]) throw new Error(`Not a hex color: ${value}`);
  const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1];
  return {
    r: parseInt(h.slice(0, 2), 16),
    g: parseInt(h.slice(2, 4), 16),
    b: parseInt(h.slice(4, 6), 16),
  };
}

/** WCAG relative luminance (0 = black, 1 = white). */
export function relativeLuminance(hex: string): number {
  const { r, g, b } = parseHex(hex);
  const lin = (v: number) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/** WCAG contrast ratio between two hex colors (1–21). */
export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x) as [
    number,
    number,
  ];
  return (hi + 0.05) / (lo + 0.05);
}

export const DARK_TEXT = '#0b0d12';
export const LIGHT_TEXT = '#ffffff';

/** Readable text on top of an accent: dark text on light accents (neon, lime, graphite-dark), white otherwise. */
export function readableTextOn(hex: string): string {
  return relativeLuminance(hex) > 0.42 ? DARK_TEXT : LIGHT_TEXT;
}

/** Hue in degrees (0–360), or null for near-grey colors (no real hue). */
export function hueOf(hex: string): number | null {
  const { r, g, b } = parseHex(hex);
  const [R, G, B] = [r / 255, g / 255, b / 255];
  const mx = Math.max(R, G, B);
  const mn = Math.min(R, G, B);
  const d = mx - mn;
  if (d < 0.15) return null;
  let h = mx === R ? ((G - B) / d) % 6 : mx === G ? (B - R) / d + 2 : (R - G) / d + 4;
  h = (h * 60 + 360) % 360;
  return h;
}

/** A green accent takes over the “OK” color so the app shows one green (CSS `data-accent-hue="green"`). */
export function isGreenHue(hex: string): boolean {
  const h = hueOf(hex);
  return h !== null && h >= 75 && h <= 170;
}

const toHex2 = (v: number) =>
  Math.round(Math.min(1, Math.max(0, v)) * 255)
    .toString(16)
    .padStart(2, '0');
const fromLinear = (c: number) =>
  c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;

/** Convert a computed CSS color (`rgb()`, `color(srgb …)`, `oklab()`, hex) to `#rrggbb`, or null
 *  for anything else. Reads no canvas, so browsers that add canvas noise (Brave) get exact values. */
export function cssColorToHex(css: string): string | null {
  const s = css.trim().toLowerCase();
  if (isHexColor(s)) {
    const { r, g, b } = parseHex(s);
    return '#' + [r, g, b].map((v) => toHex2(v / 255)).join('');
  }
  const nums = (body: string) =>
    body
      .split(/[\s,/]+/)
      .filter(Boolean)
      .map((n) => (n.endsWith('%') ? parseFloat(n) / 100 : parseFloat(n)));
  let m = /^rgba?\(([^)]+)\)$/.exec(s);
  if (m?.[1]) {
    const [r = 0, g = 0, b = 0] = nums(m[1]);
    return '#' + [r, g, b].map((v) => toHex2(v / 255)).join('');
  }
  m = /^color\(srgb ([^)]+)\)$/.exec(s);
  if (m?.[1]) {
    const [r = 0, g = 0, b = 0] = nums(m[1]);
    return '#' + [r, g, b].map(toHex2).join('');
  }
  m = /^oklab\(([^)]+)\)$/.exec(s);
  if (m?.[1]) {
    const [L = 0, A = 0, B = 0] = nums(m[1]);
    const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
    const mm = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
    const k = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
    return (
      '#' +
      [
        4.0767416621 * l - 3.3077115913 * mm + 0.2309699292 * k,
        -1.2684380046 * l + 2.6097574011 * mm - 0.3413193965 * k,
        -0.0041960863 * l - 0.7034186147 * mm + 1.707614701 * k,
      ]
        .map((c) => toHex2(fromLinear(c)))
        .join('')
    );
  }
  return null;
}
