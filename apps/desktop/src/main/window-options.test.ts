// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { createMainWindowOptions } from './window-options';

describe('createMainWindowOptions', () => {
  const preload = '/app/out/preload/index.js';
  const web = createMainWindowOptions(preload).webPreferences ?? {};

  it('isolates the renderer from Node (context isolation, no node integration, sandbox)', () => {
    expect(web.contextIsolation).toBe(true);
    expect(web.nodeIntegration).toBe(false);
    expect(web.sandbox).toBe(true);
  });

  it('never re-enables Node in workers or subframes, or weakens web security', () => {
    expect(web.nodeIntegrationInWorker).not.toBe(true);
    expect(web.nodeIntegrationInSubFrames).not.toBe(true);
    expect(web.webSecurity).not.toBe(false);
    expect(web.allowRunningInsecureContent).not.toBe(true);
  });

  it('loads the preload script it is given, per call', () => {
    expect(web.preload).toBe(preload);
    expect(createMainWindowOptions('a.js').webPreferences?.preload).toBe('a.js');
    expect(createMainWindowOptions('b.js').webPreferences?.preload).toBe('b.js');
  });
});
