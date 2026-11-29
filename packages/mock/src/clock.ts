// Virtual clock for the mock backend. Scenarios schedule work on it instead of real timers, so
// tests can jump through time deterministically (advanceBy) and the app can run at 1× / 5×.

interface Timer {
  id: number;
  at: number;
  seq: number;
  fn: () => void;
}

export type RealTimers = {
  now: () => number;
  setTimeout: (fn: () => void, ms: number) => unknown;
  clearTimeout: (handle: unknown) => void;
};

const realTimers: RealTimers = {
  now: () => Date.now(),
  setTimeout: (fn, ms) => globalThis.setTimeout(fn, ms),
  clearTimeout: (h) => globalThis.clearTimeout(h as ReturnType<typeof setTimeout>),
};

export class VirtualClock {
  private t: number;
  private timers: Timer[] = [];
  private nextId = 1;
  private seq = 0;
  // real-time driver
  private running = false;
  private speed = 1;
  private realBase = 0;
  private realHandle: unknown = null;
  private readonly real: RealTimers;

  constructor(startMs: number, real: RealTimers = realTimers) {
    this.t = startMs;
    this.real = real;
  }

  /** Current virtual time (ms since epoch). */
  now(): number {
    return this.running ? this.t + (this.real.now() - this.realBase) * this.speed : this.t;
  }

  iso(): string {
    return new Date(this.now()).toISOString();
  }

  /** Run `fn` after `delayMs` of virtual time. */
  setTimer(delayMs: number, fn: () => void): number {
    const timer = { id: this.nextId++, at: this.now() + Math.max(0, delayMs), seq: this.seq++, fn };
    this.timers.push(timer);
    this.timers.sort((a, b) => a.at - b.at || a.seq - b.seq);
    if (this.running) this.schedule();
    return timer.id;
  }

  clearTimer(id: number): void {
    this.timers = this.timers.filter((t) => t.id !== id);
  }

  pendingTimers(): number {
    return this.timers.length;
  }

  nextTimerAt(): number | null {
    return this.timers[0]?.at ?? null;
  }

  /** Manual mode (tests): move time forward, firing every timer that falls due, in order. */
  advanceBy(ms: number): void {
    this.advanceTo(this.now() + ms);
  }

  advanceTo(target: number): void {
    if (this.running) this.sync();
    for (;;) {
      const next = this.timers[0];
      if (!next || next.at > target) break;
      this.timers.shift();
      this.t = Math.max(this.t, next.at);
      if (this.running) this.realBase = this.real.now();
      next.fn();
    }
    this.t = Math.max(this.t, target);
    if (this.running) {
      this.realBase = this.real.now();
      this.schedule();
    }
  }

  /** Jump straight to the next timer and fire it (dev panel “skip ahead”). */
  skipToNext(): boolean {
    const at = this.nextTimerAt();
    if (at === null) return false;
    this.advanceTo(Math.max(at, this.now()));
    return true;
  }

  /** Real-time mode (the app): virtual time flows at `speed` × real time. */
  start(speed = this.speed): void {
    this.sync();
    this.speed = speed;
    this.running = true;
    this.realBase = this.real.now();
    this.schedule();
  }

  stop(): void {
    this.sync();
    this.running = false;
    if (this.realHandle !== null) this.real.clearTimeout(this.realHandle);
    this.realHandle = null;
  }

  setSpeed(speed: number): void {
    if (this.running) this.start(speed);
    else this.speed = speed;
  }

  getSpeed(): number {
    return this.speed;
  }

  isRunning(): boolean {
    return this.running;
  }

  private sync(): void {
    if (!this.running) return;
    const r = this.real.now();
    this.t += (r - this.realBase) * this.speed;
    this.realBase = r;
  }

  private schedule(): void {
    if (this.realHandle !== null) this.real.clearTimeout(this.realHandle);
    this.realHandle = null;
    const at = this.nextTimerAt();
    if (at === null || !this.running) return;
    const delay = Math.max(0, (at - this.now()) / this.speed);
    this.realHandle = this.real.setTimeout(() => {
      this.realHandle = null;
      this.advanceTo(this.now());
    }, delay);
  }
}
