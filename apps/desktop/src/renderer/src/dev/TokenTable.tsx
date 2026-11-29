import { cssColorToHex, PALETTE, STUDIO_TOKENS, useTheme } from '@orqivo/ui';
import { useEffect, useRef, useState } from 'react';

/** Resolve a computed CSS color to #rrggbb. Parses rgb()/color(srgb)/oklab() exactly; only other
 *  formats are painted on a 1px canvas (which Brave adds noise to, so it's the fallback). */
function toHex(color: string): string {
  const exact = cssColorToHex(color);
  if (exact) return exact;
  const cv = document.createElement('canvas');
  cv.width = cv.height = 1;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  if (!ctx) return color;
  ctx.fillStyle = '#000';
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 1, 1);
  const [r = 0, g = 0, b = 0] = ctx.getImageData(0, 0, 1, 1).data;
  return '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');
}

/** The Theme studio table, live: each token's computed value in the current theme. */
export function TokenTable() {
  const { resolved, settings } = useTheme();
  const probeRef = useRef<HTMLSpanElement>(null);
  const [values, setValues] = useState<Record<string, string>>({});

  // useEffect (not layout): runs after ThemeProvider has put the new attributes on <html>.
  useEffect(() => {
    const probe = probeRef.current;
    if (!probe) return;
    const next: Record<string, string> = {};
    for (const [token] of STUDIO_TOKENS) {
      probe.style.color = `var(${token})`;
      next[token] = toHex(getComputedStyle(probe).color);
    }
    setValues(next);
  }, [resolved]);

  const palette = PALETTE[settings.skin];
  return (
    <div className="overflow-x-auto">
      <span ref={probeRef} hidden />
      <table className="w-full min-w-[560px] border-collapse text-left text-[13px]">
        <caption className="pb-2 text-left text-xs text-ink-2">
          {settings.skin} · {resolved.mode} · accent {resolved.accent} · display font{' '}
          {resolved.font} · corners {resolved.radius}
        </caption>
        <thead>
          <tr className="border-b border-line text-xs text-ink-2">
            <th className="py-1.5 pr-3 font-semibold">Token</th>
            <th className="py-1.5 pr-3 font-semibold">Used for</th>
            <th className="py-1.5 pr-3 font-semibold">Now</th>
            <th className="py-1.5 font-semibold">Palette (light / dark)</th>
          </tr>
        </thead>
        <tbody>
          {STUDIO_TOKENS.map(([token, usedFor]) => {
            const key = token.replace('--orq-', '') as keyof typeof palette;
            const pair = palette[key];
            const v = values[token] ?? '';
            return (
              <tr key={token} className="border-b border-line/60 last:border-0">
                <td className="py-1.5 pr-3">
                  <code className="text-xs">{token}</code>
                </td>
                <td className="py-1.5 pr-3 text-ink-2">{usedFor}</td>
                <td className="py-1.5 pr-3">
                  <span className="inline-flex items-center gap-2">
                    <span
                      className="size-3.5 rounded-[4px] border border-line"
                      style={{ backgroundColor: `var(${token})` }}
                    />
                    <code className="text-xs" data-token={token}>
                      {v}
                    </code>
                  </span>
                </td>
                <td className="py-1.5 font-mono text-xs text-ink-2">
                  {pair ? `${pair[0]} / ${pair[1]}` : 'derived'}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
