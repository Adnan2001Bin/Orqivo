// Dev panel (Ctrl+Shift+D). Development builds only: App loads it behind import.meta.env.DEV,
// so production bundles don't contain it. Drives the mock: scenarios, speed, injected events,
// runtime pill state, plan, reset.
import type { Speed } from '@orqivo/mock';
import type { PlanId, RuntimeStatus } from '@orqivo/shared';
import {
  Button,
  Card,
  CardHeader,
  Dialog,
  DialogClose,
  DialogContent,
  Kbd,
  Segmented,
  Select,
  toast,
} from '@orqivo/ui';
import { FastForward, Play, RotateCcw, Wrench, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useEntitlements, useMockControls, useRuntimeStatus } from '@/client';

export default function DevPanel() {
  const controls = useMockControls();
  const [open, setOpen] = useState(false);
  const [speed, setSpeed] = useState<Speed>(() => controls?.speed() ?? '1x');
  const [confirmReset, setConfirmReset] = useState(false);
  const runtime = useRuntimeStatus();
  const ent = useEntitlements();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (!controls || !open) return null;

  const run = (id: string, name: string) => {
    try {
      const r = controls.runScenario(id);
      toast(`${name} started`, { description: r.taskId ?? r.runId ?? 'done' });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err));
    }
  };

  return (
    <aside
      aria-label="Dev panel"
      className="fixed right-4 bottom-4 z-40 max-h-[calc(100vh-32px)] w-80 overflow-y-auto"
    >
      <Card className="flex flex-col gap-4 shadow-pop">
        <CardHeader
          title={
            <span className="inline-flex items-center gap-2">
              <Wrench className="size-4 text-c1" aria-hidden /> Dev panel
            </span>
          }
          actions={
            <Button
              variant="ghost"
              size="sm"
              aria-label="Close dev panel"
              onClick={() => setOpen(false)}
            >
              <X aria-hidden /> <Kbd>Ctrl Shift D</Kbd>
            </Button>
          }
          className="mb-0"
        />

        <section aria-label="Scenarios" className="flex flex-col gap-1.5">
          <h4 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-2">
            Scenarios
          </h4>
          {controls.scenarios.map((s) => (
            <Button
              key={s.id}
              size="sm"
              variant="secondary"
              className="justify-start"
              title={s.description}
              onClick={() => run(s.id, s.name)}
            >
              <Play aria-hidden /> {s.name}
            </Button>
          ))}
        </section>

        <section aria-label="Speed" className="flex flex-col gap-1.5">
          <h4 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-2">
            Speed
          </h4>
          <div className="flex items-center gap-2">
            <Segmented
              aria-label="Speed"
              size="sm"
              value={speed}
              onValueChange={(s) => {
                controls.setSpeed(s);
                setSpeed(s);
              }}
              options={[
                { value: '1x', label: '1×' },
                { value: '5x', label: '5×' },
                { value: 'instant', label: 'Instant' },
              ]}
            />
            <Button
              size="sm"
              variant="ghost"
              title="Jump to the next scheduled thing (schedules, timeouts)"
              onClick={() => toast(controls.skipAhead() ? 'Skipped ahead' : 'Nothing scheduled')}
            >
              <FastForward aria-hidden /> Skip ahead
            </Button>
          </div>
        </section>

        <section aria-label="Inject" className="flex flex-col gap-1.5">
          <h4 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-2">
            Inject
          </h4>
          <div className="flex flex-wrap gap-1.5">
            {(['approval', 'question', 'failure'] as const).map((k) => (
              <Button
                key={k}
                size="sm"
                onClick={() => toast(`Injected ${k}`, { description: controls.inject(k).taskId })}
              >
                {k[0]!.toUpperCase() + k.slice(1)}
              </Button>
            ))}
          </div>
        </section>

        <section aria-label="State" className="grid grid-cols-2 gap-2">
          <label className="flex flex-col gap-1 text-xs font-semibold">
            Runtime
            <Select
              size="sm"
              aria-label="Runtime state"
              value={runtime.data?.state ?? 'healthy'}
              onValueChange={(v) => controls.setRuntimeState(v as RuntimeStatus['state'])}
              options={[
                { value: 'healthy', label: 'Healthy' },
                { value: 'not_signed_in', label: 'Not signed in' },
                { value: 'not_found', label: 'Not found' },
                { value: 'error', label: 'Error' },
              ]}
            />
          </label>
          <label className="flex flex-col gap-1 text-xs font-semibold">
            Plan
            <Select
              size="sm"
              aria-label="Plan"
              value={ent.data?.plan ?? 'free_beta'}
              onValueChange={(v) => controls.setPlan(v as PlanId)}
              options={[
                { value: 'free_beta', label: 'free_beta' },
                { value: 'free', label: 'free' },
                { value: 'pro', label: 'pro' },
              ]}
            />
          </label>
        </section>

        <div className="flex flex-wrap gap-2">
          <Button variant="danger" size="sm" onClick={() => setConfirmReset(true)}>
            <RotateCcw aria-hidden /> Reset data
          </Button>
          <Button
            size="sm"
            title="Start over as a brand-new install: no account, key, agents, workspaces or tasks"
            onClick={() => {
              controls.firstRun();
              toast.success('First run: onboarding starts');
            }}
          >
            First run
          </Button>
        </div>
        <Dialog open={confirmReset} onOpenChange={setConfirmReset}>
          <DialogContent
            title="Reset mock data?"
            description="Everything goes back to the seed data. Running scenarios stop."
            footer={
              <>
                <DialogClose asChild>
                  <Button variant="ghost">Cancel</Button>
                </DialogClose>
                <Button
                  variant="stop"
                  onClick={() => {
                    controls.reset();
                    setConfirmReset(false);
                    toast.success('Mock data reset');
                  }}
                >
                  Reset
                </Button>
              </>
            }
          />
        </Dialog>
      </Card>
    </aside>
  );
}
