// Scenario engine. A scenario is a generator: it does work through the backend and yields only
// when it must wait: for virtual time, for an answer, or for an approval decision. Answering,
// approving or cancelling resumes (or stops) it, synchronously and deterministically.
import type { ApprovalDecision } from '@orqivo/shared';
import type { VirtualClock } from './clock';

export type Effect =
  | { kind: 'wait'; ms: number }
  | { kind: 'ask'; questionId: string }
  | { kind: 'approval'; approvalId: string };

/** What an `approval` effect resumes with. */
export interface DecisionResult {
  decision: ApprovalDecision['decision'] | 'timeout' | 'cancelled';
  note?: string;
}

export type ScenarioGen = Generator<Effect, void, unknown>;

interface Run {
  key: string;
  gen: ScenarioGen;
  taskIds: Set<string>;
  runId: string | null;
  waiting:
    | { kind: 'timer'; id: number }
    | { kind: 'ask'; questionId: string }
    | { kind: 'approval'; approvalId: string }
    | null;
}

export interface EngineHooks {
  /** The scenario threw: mark its tasks failed. */
  onCrash(taskIds: string[], runId: string | null, error: unknown): void;
}

export class ScenarioEngine {
  private runs = new Map<string, Run>();
  private seq = 0;
  /** 1 = waits take their full virtual time; 0 = instant. */
  waitScale = 1;

  constructor(
    private readonly clock: VirtualClock,
    private readonly hooks: EngineHooks,
  ) {}

  /**
   * Start a scenario. `taskIds` is kept by reference: a workflow scenario adds the tasks it creates
   * mid-run, so cancelling one of them finds (and stops) the whole run.
   */
  start(gen: ScenarioGen, owner: { taskIds?: Set<string>; runId?: string | null } = {}): string {
    const key = `run-${++this.seq}`;
    const run: Run = {
      key,
      gen,
      taskIds: owner.taskIds ?? new Set(),
      runId: owner.runId ?? null,
      waiting: null,
    };
    this.runs.set(key, run);
    this.step(run, undefined);
    return key;
  }

  isLive(taskId: string): boolean {
    return [...this.runs.values()].some((r) => r.taskIds.has(taskId));
  }

  isRunLive(runId: string): boolean {
    return [...this.runs.values()].some((r) => r.runId === runId);
  }

  activeCount(): number {
    return this.runs.size;
  }

  answer(questionId: string, answer: string): boolean {
    const run = [...this.runs.values()].find(
      (r) => r.waiting?.kind === 'ask' && r.waiting.questionId === questionId,
    );
    if (!run) return false;
    run.waiting = null;
    this.step(run, answer);
    return true;
  }

  decide(approvalId: string, result: DecisionResult): boolean {
    const run = [...this.runs.values()].find(
      (r) => r.waiting?.kind === 'approval' && r.waiting.approvalId === approvalId,
    );
    if (!run) return false;
    run.waiting = null;
    this.step(run, result);
    return true;
  }

  /** Stop the run that owns this task (or workflow run). Returns the task ids it owned. */
  cancel(match: { taskId?: string; runId?: string }): string[] {
    const run = [...this.runs.values()].find(
      (r) =>
        (match.taskId && r.taskIds.has(match.taskId)) || (match.runId && r.runId === match.runId),
    );
    if (!run) return [];
    this.drop(run);
    try {
      run.gen.return(undefined);
    } catch {
      // a finally block threw while stopping; the run is gone either way
    }
    return [...run.taskIds];
  }

  cancelAll(): void {
    for (const run of [...this.runs.values()]) {
      this.drop(run);
      try {
        run.gen.return(undefined);
      } catch {
        // ignore
      }
    }
  }

  private drop(run: Run): void {
    if (run.waiting?.kind === 'timer') this.clock.clearTimer(run.waiting.id);
    run.waiting = null;
    this.runs.delete(run.key);
  }

  private step(run: Run, input: unknown): void {
    let res: IteratorResult<Effect, void>;
    try {
      res = run.gen.next(input);
    } catch (err) {
      this.runs.delete(run.key);
      this.hooks.onCrash([...run.taskIds], run.runId, err);
      return;
    }
    if (res.done) {
      this.runs.delete(run.key);
      return;
    }
    const eff = res.value;
    if (eff.kind === 'wait') {
      const id = this.clock.setTimer(eff.ms * this.waitScale, () => {
        if (!this.runs.has(run.key)) return;
        run.waiting = null;
        this.step(run, undefined);
      });
      run.waiting = { kind: 'timer', id };
    } else if (eff.kind === 'ask') {
      run.waiting = { kind: 'ask', questionId: eff.questionId };
    } else {
      run.waiting = { kind: 'approval', approvalId: eff.approvalId };
    }
  }
}

/* ---------- effect helpers for scenario code ---------- */

export function* wait(ms: number): Generator<Effect, void, unknown> {
  yield { kind: 'wait', ms };
}

export function* awaitAnswer(questionId: string): Generator<Effect, string, unknown> {
  return (yield { kind: 'ask', questionId }) as string;
}

export function* awaitDecision(approvalId: string): Generator<Effect, DecisionResult, unknown> {
  return (yield { kind: 'approval', approvalId }) as DecisionResult;
}
