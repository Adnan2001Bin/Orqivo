// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AreaChart, BarChart } from './cartesian';
import { ChartLegend, niceTicks } from './parts';
import { chartToneError, showLegend } from './rules';
import { Donut, Gauge, HBarChart, Heatmap, Sparkline } from './svg-charts';

describe('chart rules', () => {
  it('the accent never shares a chart with status colors', () => {
    expect(chartToneError(['accent'])).toBeNull();
    expect(chartToneError(['done', 'failed', 'waiting'])).toBeNull();
    expect(chartToneError(['accent', 'failed'])).toMatch(/never shares a chart/);
    expect(chartToneError(['accent', 'accent'])).toMatch(/never shares|Only one/);
  });

  it('legend only for 2+ series', () => {
    expect(showLegend(1)).toBe(false);
    expect(showLegend(2)).toBe(true);
    const { container } = render(<ChartLegend items={[{ label: 'Tasks', tone: 'accent' }]} />);
    expect(container.innerHTML).toBe('');
    render(
      <ChartLegend
        items={[
          { label: 'Completed', tone: 'done' },
          { label: 'Failed', tone: 'failed' },
        ]}
      />,
    );
    expect(screen.getByRole('list', { name: 'Legend' }).textContent).toBe('CompletedFailed');
  });

  it('nice ticks', () => {
    expect(niceTicks(96)).toEqual([0, 50, 100]);
    expect(niceTicks(47)).toEqual([0, 25, 50]);
    expect(niceTicks(12, 4)).toEqual([0, 5, 10, 15]);
    expect(niceTicks(0)).toEqual([0, 1]);
  });
});

describe('charts render', () => {
  it('AreaChart refuses accent + status in one chart', () => {
    expect(() =>
      render(
        <AreaChart
          title="Bad"
          width={400}
          data={[{ label: 'Mon', a: 1, b: 2 }]}
          series={[
            { key: 'a', label: 'Tasks', tone: 'accent' },
            { key: 'b', label: 'Failed', tone: 'failed' },
          ]}
        />,
      ),
    ).toThrow(/never shares a chart/);
  });

  it('AreaChart (completed vs failed) shows a legend; BarChart (one series) does not', () => {
    render(
      <>
        <AreaChart
          title="Tasks over time"
          width={400}
          data={[
            { label: 'Mon', done: 3, failed: 1 },
            { label: 'Tue', done: 5, failed: 0 },
          ]}
          series={[
            { key: 'done', label: 'Completed', tone: 'done' },
            { key: 'failed', label: 'Failed', tone: 'failed' },
          ]}
        />
        <BarChart
          title="Tasks by agent"
          unit="tasks"
          width={400}
          data={[
            { label: 'Dev', value: 96 },
            { label: 'Tester', value: 58 },
          ]}
        />
      </>,
    );
    expect(screen.getAllByRole('list', { name: 'Legend' })).toHaveLength(1);
  });

  it('Donut describes every segment for screen readers', () => {
    render(
      <Donut
        title="Outcomes"
        sub="tasks"
        segments={[
          { label: 'Completed', value: 95, tone: 'done' },
          { label: 'Failed', value: 5, tone: 'failed' },
        ]}
      />,
    );
    expect(screen.getByRole('img').getAttribute('aria-label')).toBe(
      'Outcomes: Completed 95 (95.0%), Failed 5 (5.0%)',
    );
    expect(screen.getByText('95.0%')).toBeTruthy();
  });

  it('Gauge is a meter; Sparkline and HBar are labelled', () => {
    render(
      <>
        <Gauge value={72.4} label="Success rate" />
        <Sparkline label="Tasks per day" points={[1, 3, 2]} />
        <HBarChart
          title="Scheduled"
          rows={[{ key: 't', name: 'Tester', label: 'Tester', value: 12 }]}
        />
        <Heatmap title="Activity" unit="tasks" rowLabels={['Mon']} values={[[0, 2, 4]]} />
      </>,
    );
    const meter = screen.getByRole('meter', { name: 'Success rate' });
    expect(meter.getAttribute('aria-valuenow')).toBe('72');
    expect(screen.getByRole('img', { name: 'Tasks per day' })).toBeTruthy();
    expect(screen.getByLabelText('Tester: 12')).toBeTruthy();
    expect(screen.getByTitle('Mon 2: 4 tasks')).toBeTruthy();
  });
});
