// Phase 1: the app runs on MockClient. Phase 2 (C16/C23) swaps this for the preload bridge
// (window.orqivo), which exposes the same OrqivoClient interface.
import { MockClient, type MockControls, type Speed } from '@orqivo/mock';
import type { OrqivoClient } from '@orqivo/shared';

export interface AppClient {
  client: OrqivoClient;
  /** Dev-only mock controls (dev panel, test hooks). Null with a real backend. */
  controls: MockControls | null;
  /** Scenario to start once the app has rendered (`?scenario=s1`). */
  startScenario: string | null;
}

/**
 * Dev/test URL hooks (dev server only), so E2E runs are deterministic:
 * `?scenario=s1&speed=instant&seed=1&reset=1`; `?fresh=1` starts as a brand-new install.
 */
export function createAppClient(search = globalThis.location?.search ?? ''): AppClient {
  const params = new URLSearchParams(search);
  const dev = import.meta.env.DEV;
  const speedParam = params.get('speed');
  const speed: Speed | undefined =
    dev && (speedParam === '1x' || speedParam === '5x' || speedParam === 'instant')
      ? speedParam
      : undefined;
  const seed = dev && params.get('seed') ? Number(params.get('seed')) || 1 : 1;
  const client = new MockClient({ seed, speed });
  if (dev && params.get('fresh') === '1') client.controls.firstRun();
  else if (dev && params.get('reset') === '1') client.controls.reset();
  return {
    client,
    controls: client.controls,
    startScenario: dev ? params.get('scenario') : null,
  };
}
