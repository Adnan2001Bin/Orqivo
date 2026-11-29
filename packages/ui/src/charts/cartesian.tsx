import {
  Area,
  AreaChart as RAreaChart,
  Bar,
  BarChart as RBarChart,
  CartesianGrid,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { cn } from '../cn';
import { ChartLegend, niceTicks, TooltipCard } from './parts';
import { assertChartTones, TONE_COLOR, TONE_SOFT, type ChartTone } from './rules';

const axisTick = { fill: 'var(--orq-ink-2)', fontSize: 11 };

interface SizeProps {
  /** Pixel height of the plot. */
  height?: number;
  /** Fixed width; omit to fill the container (responsive). */
  width?: number;
  className?: string;
}

/* ---------- BarChart: one series, the accent ---------- */

export interface BarChartProps extends SizeProps {
  data: ReadonlyArray<{ label: string; value: number }>;
  /** What the number is, for the tooltip and screen readers (“tasks”). */
  unit: string;
  /** Accessible title, e.g. “Tasks by agent”. */
  title: string;
  yLabel?: string;
}

export function BarChart({
  data,
  unit,
  title,
  yLabel,
  height = 180,
  width,
  className,
}: BarChartProps) {
  const ticks = niceTicks(Math.max(...data.map((d) => d.value), 0));
  return (
    <div className={cn('min-w-0', className)} style={width ? { width } : undefined}>
      <RBarChart
        data={[...data]}
        title={title}
        width={width}
        height={height}
        responsive={width === undefined}
        style={width === undefined ? { width: '100%', height } : undefined}
        margin={{ top: 8, right: 4, bottom: 0, left: yLabel ? 4 : -16 }}
      >
        <CartesianGrid vertical={false} stroke="var(--orq-grid)" />
        <XAxis dataKey="label" tickLine={false} axisLine={false} tick={axisTick} interval={0} />
        <YAxis
          ticks={ticks}
          domain={[0, ticks[ticks.length - 1] ?? 'auto']}
          tickLine={false}
          axisLine={false}
          tick={axisTick}
          width={yLabel ? 44 : 40}
          label={
            yLabel
              ? {
                  value: yLabel,
                  angle: -90,
                  position: 'insideLeft',
                  fill: 'var(--orq-ink-2)',
                  fontSize: 11,
                }
              : undefined
          }
        />
        <Tooltip
          cursor={{ fill: 'color-mix(in oklab, var(--orq-ink-2) 9%, transparent)', radius: 6 }}
          content={({ active, payload, label }) =>
            active && payload?.[0] ? (
              <TooltipCard
                title={label}
                rows={[{ label: unit, value: String(payload[0].value), tone: 'accent' }]}
              />
            ) : null
          }
        />
        <Bar
          dataKey="value"
          name={unit}
          fill={TONE_COLOR.accent}
          radius={[4, 4, 0, 0]}
          maxBarSize={18}
          className="orq-bar-glow"
          isAnimationActive={false}
        />
      </RBarChart>
    </div>
  );
}

/* ---------- AreaChart: status series over time (Completed vs Failed) ---------- */

export interface AreaSeries {
  key: string;
  label: string;
  tone: ChartTone;
}

export interface AreaChartProps extends SizeProps {
  data: ReadonlyArray<Record<string, number | string>>;
  /** Key of the x label in each row (default “label”). */
  xKey?: string;
  series: ReadonlyArray<AreaSeries>;
  title: string;
  /** Show the legend above the plot (it's hidden anyway for a single series). */
  legend?: boolean;
}

export function AreaChart({
  data,
  xKey = 'label',
  series,
  title,
  legend = true,
  height = 160,
  width,
  className,
}: AreaChartProps) {
  assertChartTones(series.map((s) => s.tone));
  const max = Math.max(0, ...data.flatMap((row) => series.map((s) => Number(row[s.key]) || 0)));
  const ticks = niceTicks(max);
  return (
    <div
      className={cn('flex min-w-0 flex-col gap-2', className)}
      style={width ? { width } : undefined}
    >
      {legend ? <ChartLegend items={series} className="self-end" /> : null}
      <RAreaChart
        data={[...data]}
        title={title}
        width={width}
        height={height}
        responsive={width === undefined}
        style={width === undefined ? { width: '100%', height } : undefined}
        margin={{ top: 6, right: 4, bottom: 0, left: -16 }}
      >
        <CartesianGrid vertical={false} stroke="var(--orq-grid)" />
        <XAxis dataKey={xKey} tickLine={false} axisLine={false} tick={axisTick} />
        <YAxis
          ticks={ticks}
          domain={[0, ticks[ticks.length - 1] ?? 'auto']}
          tickLine={false}
          axisLine={false}
          tick={axisTick}
          width={40}
        />
        <Tooltip
          cursor={{ stroke: 'var(--orq-ink-2)', strokeDasharray: '3 3' }}
          content={({ active, payload, label }) =>
            active && payload?.length ? (
              <TooltipCard
                title={label}
                rows={series.map((s) => ({
                  label: s.label,
                  tone: s.tone,
                  value: String(payload.find((p) => p.dataKey === s.key)?.value ?? '–'),
                }))}
              />
            ) : null
          }
        />
        {series.map((s) => (
          <Area
            key={s.key}
            dataKey={s.key}
            name={s.label}
            type="monotone"
            stroke={TONE_COLOR[s.tone]}
            strokeWidth={2}
            fill={TONE_SOFT[s.tone]}
            fillOpacity={1}
            activeDot={{ r: 3.5, strokeWidth: 0, fill: TONE_COLOR[s.tone] }}
            isAnimationActive={false}
          />
        ))}
      </RAreaChart>
    </div>
  );
}
