import { Check, RotateCcw } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { cn } from '../cn';
import { Button } from '../components/button';
import { Input } from '../components/input';
import { Segmented } from '../components/tabs';
import { isHexColor } from './color';
import { ACCENTS, ACCENT_IDS, SKINS, accentColor, type Skin, type ThemeSettings } from './presets';
import { useTheme } from './ThemeProvider';

function Row({
  label,
  styleDefault,
  children,
}: {
  label: string;
  /** What “From style” means for this part under the current style. */
  styleDefault?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-2">
        {label}
        {styleDefault ? (
          <span className="font-normal normal-case tracking-normal"> · style: {styleDefault}</span>
        ) : null}
      </span>
      {children}
    </div>
  );
}

const FROM_STYLE = 'From style';

/** Every theme switch in one panel: style, mode, accent and the per-part overrides. Used by the
 *  /dev/ui gallery (in-app Theme studio) and later by Settings › Appearance. */
export function ThemePanel({ className }: { className?: string }) {
  const { settings, resolved, setSettings, resetSettings } = useTheme();
  const [custom, setCustom] = useState(isHexColor(settings.accent) ? settings.accent : '');
  const skin = SKINS[settings.skin];
  const set =
    <K extends keyof ThemeSettings>(key: K) =>
    (value: ThemeSettings[K]) =>
      setSettings({ [key]: value });

  return (
    <div className={cn('flex flex-col gap-4', className)}>
      <Row label="Style">
        <Segmented
          aria-label="Style"
          value={settings.skin}
          onValueChange={set('skin')}
          options={(Object.keys(SKINS) as Skin[]).map((s) => ({ value: s, label: SKINS[s].label }))}
        />
      </Row>
      <Row label="Mode">
        <Segmented
          aria-label="Mode"
          value={settings.mode}
          onValueChange={set('mode')}
          options={[
            { value: 'system', label: 'Follow system' },
            { value: 'dark', label: 'Dark' },
            { value: 'light', label: 'Light' },
          ]}
        />
      </Row>
      <Row label="Accent">
        <div role="radiogroup" aria-label="Accent" className="flex flex-wrap gap-1.5">
          {ACCENT_IDS.map((id) => {
            const on = settings.accent === id;
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={on}
                aria-label={ACCENTS[id].label}
                title={ACCENTS[id].label}
                onClick={() => setSettings({ accent: id })}
                className={cn(
                  'grid size-7 cursor-pointer place-items-center rounded-full border-2 transition-transform hover:scale-110',
                  on ? 'border-ink' : 'border-transparent',
                )}
                style={{ backgroundColor: accentColor(id, resolved.mode) }}
              >
                {on ? (
                  <Check className="size-3.5" style={{ color: resolved.accentFg }} aria-hidden />
                ) : null}
              </button>
            );
          })}
        </div>
        <form
          className="flex gap-1.5"
          onSubmit={(e) => {
            e.preventDefault();
            if (isHexColor(custom))
              setSettings({ accent: custom.startsWith('#') ? custom : `#${custom}` });
          }}
        >
          <Input
            aria-label="Custom accent (hex)"
            placeholder="#e11d48"
            value={custom}
            onChange={(e) => setCustom(e.target.value)}
            aria-invalid={custom !== '' && !isHexColor(custom) ? true : undefined}
            className="h-7 font-mono text-xs"
          />
          <Button type="submit" size="sm" disabled={!isHexColor(custom)}>
            Use
          </Button>
        </form>
      </Row>
      <Row label="Display font" styleDefault={skin.font}>
        <Segmented
          aria-label="Display font"
          size="sm"
          value={settings.font}
          onValueChange={set('font')}
          options={[
            { value: 'auto', label: FROM_STYLE },
            { value: 'wide', label: 'Wide' },
            { value: 'grotesk', label: 'Grotesk' },
            { value: 'inter', label: 'Inter' },
          ]}
        />
      </Row>
      <Row label="Corners" styleDefault={skin.radius}>
        <Segmented
          aria-label="Corners"
          size="sm"
          value={settings.radius}
          onValueChange={set('radius')}
          options={[
            { value: 'auto', label: FROM_STYLE },
            { value: 'pill', label: 'Pill' },
            { value: 'soft', label: 'Soft' },
            { value: 'sharp', label: 'Sharp' },
          ]}
        />
      </Row>
      <Row label="Effects" styleDefault={skin.effects}>
        <Segmented
          aria-label="Effects"
          size="sm"
          value={settings.effects}
          onValueChange={set('effects')}
          options={[
            { value: 'auto', label: FROM_STYLE },
            { value: 'glow', label: 'Glow' },
            { value: 'flat', label: 'Flat' },
          ]}
        />
      </Row>
      <Row label="Heading case" styleDefault={skin.headingCase}>
        <Segmented
          aria-label="Heading case"
          size="sm"
          value={settings.headingCase}
          onValueChange={set('headingCase')}
          options={[
            { value: 'auto', label: FROM_STYLE },
            { value: 'upper', label: 'UPPER' },
            { value: 'sentence', label: 'Sentence' },
          ]}
        />
      </Row>
      <Button variant="ghost" size="sm" className="self-start" onClick={resetSettings}>
        <RotateCcw aria-hidden /> Reset to defaults
      </Button>
    </div>
  );
}
