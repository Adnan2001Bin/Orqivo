import { describe, expect, it, vi } from 'vitest';
import { VirtualClock } from '../src';
import { createRng } from '../src/rng';

describe('VirtualClock', () => {
  it('fires timers in time order (ties in creation order) when advanced', () => {
    const c = new VirtualClock(1000);
    const log: string[] = [];
    c.setTimer(300, () => log.push('c'));
    c.setTimer(100, () => log.push('a'));
    c.setTimer(100, () => log.push('b'));
    c.advanceBy(150);
    expect(log).toEqual(['a', 'b']);
    expect(c.now()).toBe(1150);
    c.advanceBy(1000);
    expect(log).toEqual(['a', 'b', 'c']);
  });

  it('timers scheduled by timers fire within the same advance', () => {
    const c = new VirtualClock(0);
    const log: number[] = [];
    c.setTimer(10, () => {
      log.push(c.now());
      c.setTimer(10, () => log.push(c.now()));
    });
    c.advanceBy(100);
    expect(log).toEqual([10, 20]);
  });

  it('clearTimer and skipToNext', () => {
    const c = new VirtualClock(0);
    const fn = vi.fn();
    const id = c.setTimer(50, fn);
    c.clearTimer(id);
    c.setTimer(5_000, fn);
    expect(c.skipToNext()).toBe(true);
    expect(c.now()).toBe(5_000);
    expect(fn).toHaveBeenCalledOnce();
    expect(c.skipToNext()).toBe(false);
  });

  it('real-time mode runs at the chosen speed', () => {
    let real = 0;
    const pending: { at: number; fn: () => void }[] = [];
    const c = new VirtualClock(0, {
      now: () => real,
      setTimeout: (fn, ms) => pending.push({ at: real + ms, fn }),
      clearTimeout: () => {},
    });
    const fn = vi.fn();
    c.start(5);
    c.setTimer(1000, fn);
    expect(pending.at(-1)!.at).toBe(200); // 1000 virtual ms at 5× = 200 real ms
    real = 200;
    pending.at(-1)!.fn();
    expect(fn).toHaveBeenCalledOnce();
    expect(c.now()).toBe(1000);
  });
});

describe('seeded rng', () => {
  it('is deterministic per seed', () => {
    const a = createRng(42);
    const b = createRng(42);
    expect([a.next(), a.int(1, 6), a.pick(['x', 'y', 'z'])]).toEqual([
      b.next(),
      b.int(1, 6),
      b.pick(['x', 'y', 'z']),
    ]);
    expect(createRng(1).next()).not.toBe(createRng(2).next());
  });
});
