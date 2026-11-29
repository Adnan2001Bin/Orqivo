import { describe, expect, it } from 'vitest';
import { SAFETY_FEATURES, can } from './entitlements';
import { TaskEvent } from './schemas/work';

describe('can(feature)', () => {
  it('free_beta: everything on', () => {
    expect(can({ plan: 'free_beta', usage: {} }, 'workflows.events')).toBe(true);
    expect(
      can({ plan: 'free_beta', usage: { activeSchedules: 99 } }, 'workflows.schedule', true),
    ).toBe(true);
  });

  it('free: only listed features, with limits', () => {
    expect(can({ plan: 'free', usage: {} }, 'workflows.events')).toBe(false);
    expect(can({ plan: 'free', usage: {} }, 'sync')).toBe(false);
    expect(can({ plan: 'free', usage: { activeSchedules: 2 } }, 'workflows.schedule', true)).toBe(
      true,
    );
    expect(can({ plan: 'free', usage: { activeSchedules: 3 } }, 'workflows.schedule', true)).toBe(
      false,
    );
    expect(can({ plan: 'free', usage: { activeSchedules: 3 } }, 'workflows.schedule')).toBe(true);
  });

  it('safety is never paywalled, on any plan', () => {
    for (const plan of ['free_beta', 'free', 'pro', 'team'] as const) {
      for (const f of SAFETY_FEATURES)
        expect(can({ plan, usage: {} }, f), `${plan}/${f}`).toBe(true);
    }
  });
});

describe('TaskEvent schema', () => {
  it('accepts a normalized event and rejects an unknown type', () => {
    const base = { taskId: 'T-1', seq: 1, at: '2026-11-30T10:00:00.000Z' };
    expect(TaskEvent.safeParse({ ...base, type: 'message.delta', text: 'hi' }).success).toBe(true);
    expect(TaskEvent.safeParse({ ...base, type: 'mystery' }).success).toBe(false);
    expect(
      TaskEvent.safeParse({
        ...base,
        type: 'usage',
        usage: { inputTokens: -1, outputTokens: 0, costUsdEstimate: 0 },
      }).success,
    ).toBe(false);
  });
});
