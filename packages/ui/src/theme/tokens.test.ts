// tokens.css must carry exactly the Theme studio values (palette.ts mirrors them), and the
// palette must keep body and muted text readable (WCAG AA) on cards in every style and mode.
import { describe, expect, it } from 'vitest';
import { contrastRatio } from './color';
import { GREEN_ACCENT_TEAL, PALETTE, type PaletteToken } from './palette';
import tokensCss from './tokens.css?raw';

// Comments stripped; whitespace inside parentheses dropped (Prettier wraps long values).
const css = tokensCss
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/\(\s+/g, '(')
  .replace(/\s+\)/g, ')');

/** Declarations of the block whose selector list contains `selector`. */
function block(selector: string): Record<string, string> {
  const re = /([^{}]+)\{([^{}]*)\}/g;
  for (let m = re.exec(css); m; m = re.exec(css)) {
    const selectors = (m[1] ?? '').split(',').map((s) => s.trim());
    if (!selectors.includes(selector)) continue;
    const decls: Record<string, string> = {};
    for (const d of (m[2] ?? '').split(';')) {
      const i = d.indexOf(':');
      if (i > 0)
        decls[d.slice(0, i).trim()] = d
          .slice(i + 1)
          .trim()
          .replace(/\s+/g, ' ');
    }
    return decls;
  }
  throw new Error(`No block for ${selector}`);
}

const SKIN_SELECTOR = {
  phoenix: ":root[data-skin='phoenix']",
  classic: ":root[data-skin='classic']",
} as const;

describe('tokens.css matches the Theme studio palette', () => {
  for (const skin of ['phoenix', 'classic'] as const) {
    it(`${skin}: every palette color, light and dark`, () => {
      const decls = block(SKIN_SELECTOR[skin]);
      for (const [token, [light, dark]] of Object.entries(PALETTE[skin]) as [
        PaletteToken,
        readonly [string, string],
      ][]) {
        expect(decls[`--orq-${token}`], token).toBe(`light-dark(${light}, ${dark})`);
      }
    });
  }

  it('Phoenix is also the default when no style is set', () => {
    expect(css).toMatch(/:root,\s*:root\[data-skin='phoenix'\]\s*\{/);
  });

  it('green accent: OK uses the accent, read-only turns slate', () => {
    const d = block(":root[data-accent-hue='green']");
    expect(d['--orq-ok']).toBe('var(--orq-c1)');
    expect(d['--orq-teal']).toBe(`light-dark(${GREEN_ACCENT_TEAL[0]}, ${GREEN_ACCENT_TEAL[1]})`);
  });

  it('chart accent is the accent in dark, darkened 76% in light', () => {
    const d = block(':root');
    expect(css).toContain(
      '--orq-c1: light-dark(color-mix(in oklab, var(--orq-accent) 76%, #0b0d12), var(--orq-accent));',
    );
    expect(d['--orq-accent']).toBe('#3ddc84');
  });

  it('corners: pill 16/999/11, soft 10/7/8, sharp 4/3/3', () => {
    expect(block(":root[data-radius='pill']")).toMatchObject({
      '--orq-r': '16px',
      '--orq-r-ctl': '999px',
      '--orq-r-in': '11px',
    });
    expect(block(":root[data-radius='soft']")).toMatchObject({
      '--orq-r': '10px',
      '--orq-r-ctl': '7px',
      '--orq-r-in': '8px',
    });
    expect(block(":root[data-radius='sharp']")).toMatchObject({
      '--orq-r': '4px',
      '--orq-r-ctl': '3px',
      '--orq-r-in': '3px',
    });
  });

  it('every theme attribute value has a block', () => {
    for (const sel of [
      ":root[data-theme='dark']",
      ":root[data-theme='light']",
      ":root[data-font='wide']",
      ":root[data-font='grotesk']",
      ":root[data-font='inter']",
      ":root[data-case='upper']",
      ":root[data-case='sentence']",
      ":root[data-fx='glow']",
      ":root[data-fx='flat']",
    ]) {
      expect(() => block(sel), sel).not.toThrow();
    }
  });
});

describe('palette readability (WCAG AA 4.5:1)', () => {
  for (const skin of ['phoenix', 'classic'] as const) {
    for (const [mode, i] of [
      ['light', 0],
      ['dark', 1],
    ] as const) {
      it(`${skin} ${mode}: text and muted text on the app background, cards and raised surfaces`, () => {
        const p = PALETTE[skin];
        for (const bg of ['bg', 'surface', 'surface-2'] as const) {
          expect(contrastRatio(p.ink[i], p[bg][i]), `ink on ${bg}`).toBeGreaterThanOrEqual(4.5);
          expect(contrastRatio(p['ink-2'][i], p[bg][i]), `ink-2 on ${bg}`).toBeGreaterThanOrEqual(
            4.5,
          );
        }
      });
    }
  }
});
