import type { TaskEvent } from '@orqivo/shared';
import { MockClient, VirtualClock, memoryStorage, type StorageLike } from '../src';

/** Fixed start: Monday 2026-11-30 10:00 UTC. */
export const T0 = Date.parse('2026-11-30T10:00:00.000Z');

export function makeClient(opts: { storage?: StorageLike; seed?: number } = {}) {
  const clock = new VirtualClock(T0);
  const client = new MockClient({
    clock,
    latency: 0,
    storage: opts.storage ?? memoryStorage(),
    seed: opts.seed ?? 1,
  });
  return { client, clock, controls: client.controls };
}

export const MIN = 60_000;

/** Let promise callbacks run (latency is 0, so responses resolve as microtasks). */
export const flush = () => new Promise<void>((r) => setTimeout(r, 0));

export function types(events: TaskEvent[]): string[] {
  return events.map((e) => (e.type === 'status' ? `status:${e.status}` : e.type));
}

/** Collapse runs of the same type (message.delta × 12 → message.delta). */
export function compact(list: string[]): string[] {
  return list.filter((t, i) => t !== list[i - 1]);
}
