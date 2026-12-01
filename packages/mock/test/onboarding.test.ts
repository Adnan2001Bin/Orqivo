// First run: empty install, API key connect, system check, folder picker, add workspace and
// template install with the levels the user confirmed.
import { QUERY_SCHEMAS, SystemCheck } from '@orqivo/shared';
import { describe, expect, it } from 'vitest';
import { memoryStorage } from '../src';
import { MOCK_HOME } from '../src/folders';
import { flush, makeClient } from './helpers';

const KEY = `sk-ant-api03-${'Zq9_x-Y8w7'.repeat(5)}`;

function freshClient() {
  const storage = memoryStorage();
  const made = makeClient({ storage });
  made.controls.firstRun();
  return { ...made, storage };
}

describe('first run', () => {
  it('starts empty and not onboarded; the demo seed counts as onboarded', async () => {
    const demo = makeClient();
    const demoSettings = await demo.client.getSettings();
    expect(demoSettings.onboarding.completedAt).not.toBeNull();
    expect(demoSettings.account.email).toBe('you@example.com');

    const { client } = freshClient();
    const s = await client.getSettings();
    expect(s.onboarding.completedAt).toBeNull();
    expect(s.account.email).toBeNull();
    expect(s.connection.apiKeyHint).toBeNull();
    expect(s.security.defaultPermission).toBe('read_only');
    expect(await client.listAgents()).toEqual([]);
    expect(await client.listWorkspaces()).toEqual([]);
    expect(await client.listTasks()).toEqual([]);
    expect((await client.listTemplates()).length).toBeGreaterThan(5);
    // every query still validates on the empty state
    expect(QUERY_SCHEMAS.getMetrics.safeParse(await client.getMetrics('7d')).success).toBe(true);
    expect(QUERY_SCHEMAS.getSettings.safeParse(s).success).toBe(true);
  });
});

describe('connectApiKey', () => {
  it('rejects bad formats and subscription tokens, and refuses a “revoked” key', async () => {
    const { client } = freshClient();
    await expect(client.connectApiKey('hello')).rejects.toThrow(/sk-ant-/);
    await expect(client.connectApiKey(`sk-ant-oat01-${'x'.repeat(60)}`)).rejects.toThrow(
      /never accepts/,
    );
    await expect(client.connectApiKey(`sk-ant-api03-revoked${'x'.repeat(40)}`)).rejects.toThrow(
      /refused/,
    );
    expect((await client.getSettings()).connection.apiKeyHint).toBeNull();
  });

  it('stores only a masked hint, never the key (not even in saved mock data)', async () => {
    const { client, storage } = freshClient();
    const conn = await client.connectApiKey(KEY);
    expect(conn).toEqual({
      mode: 'api_key',
      apiKeyHint: `sk-ant-•••• ${KEY.slice(-4)}`,
      provider: null,
    });
    await flush();
    const saved = storage.getItem('orqivo.mock.v1') ?? '';
    expect(saved).toContain(conn.apiKeyHint);
    expect(saved).not.toContain(KEY);
    expect(saved).not.toContain(KEY.slice(0, 24));
  });
});

describe('runSystemCheck', () => {
  it('fails the connection until a key is verified, then is ready', async () => {
    const { client } = freshClient();
    const before = SystemCheck.parse(await client.runSystemCheck());
    expect(before.ready).toBe(false);
    expect(before.items.find((i) => i.id === 'connection')).toMatchObject({
      state: 'fail',
      fix: expect.stringMatching(/paste your api key/i),
    });
    await client.connectApiKey(KEY);
    const after = await client.runSystemCheck();
    expect(after.ready).toBe(true);
    expect(after.items.map((i) => i.state)).toEqual(['ok', 'ok', 'ok', 'ok']);
  });

  it('shows a fix-it state when the test prompt fails', async () => {
    const { client, controls } = freshClient();
    await client.connectApiKey(KEY);
    controls.setRuntimeState('error');
    const res = await client.runSystemCheck();
    expect(res.ready).toBe(false);
    expect(res.items.find((i) => i.id === 'test')).toMatchObject({
      state: 'fail',
      fix: expect.stringMatching(/re-run/),
    });
  });
});

describe('folders and workspaces', () => {
  it('browses the fake home tree', async () => {
    const { client } = freshClient();
    const home = await client.browseFolders();
    expect(home.path).toBe(MOCK_HOME);
    expect(home.parent).toBeNull();
    expect(home.entries.map((e) => e.name)).toContain('projects');
    const projects = await client.browseFolders(`${MOCK_HOME}\\projects`);
    expect(projects.parent).toBe(MOCK_HOME);
    expect(projects.entries.map((e) => e.name)).toEqual(['blog', 'crm-saas', 'furniture-shop']);
    await expect(client.browseFolders('D:\\nope')).rejects.toThrow(/not found/);
  });

  it('adds a folder read-only, keeps protected paths at None, and is idempotent', async () => {
    const { client } = freshClient();
    const root = `${MOCK_HOME}\\projects\\furniture-shop`;
    const ws = await client.addWorkspace({ rootPath: root });
    expect(ws).toMatchObject({ id: 'furniture-shop', name: 'furniture-shop', rootPath: root });
    expect(ws.git).toEqual({ branch: 'main', uncommitted: 0 });
    expect(ws.folders.find((f) => f.path === '.env')?.access).toBe('none');
    expect(ws.folders.filter((f) => f.path !== '.env').every((f) => f.access === 'read')).toBe(
      true,
    );
    expect(ws.folders.some((f) => f.path === '.git')).toBe(false);
    const again = await client.addWorkspace({ rootPath: `${root}\\` });
    expect(again.id).toBe(ws.id);
    expect(await client.listWorkspaces()).toHaveLength(1);
  });
});

describe('installTemplate with confirmed levels', () => {
  it('installs every agent at the level the user chose (Read-only unless raised)', async () => {
    const { client } = freshClient();
    const ws = await client.addWorkspace({ rootPath: `${MOCK_HOME}\\projects\\furniture-shop` });
    const { agents, workflows } = await client.installTemplate({
      templateId: 'full-stack-team',
      workspaceId: ws.id,
      permissionLevels: {
        dev: 'read_only',
        reviewer: 'read_only',
        tester: 'assisted',
        docs: 'read_only',
      },
    });
    expect(agents.map((a) => [a.name, a.permissionLevel])).toEqual([
      ['Dev Assistant', 'read_only'],
      ['Code Reviewer', 'read_only'],
      ['Tester', 'assisted'],
      ['Docs Writer', 'read_only'],
    ]);
    expect(workflows).toHaveLength(2);
    expect((await client.getWorkspace(ws.id)).agentIds).toHaveLength(4);

    const task = await client.createTask({
      agentId: agents[0]!.id,
      workspaceId: ws.id,
      prompt: 'Explain my project structure',
    });
    expect(task.id).toBe('T-1');
    expect(['queued', 'running']).toContain((await client.getTask(task.id)).status);
  });
});
