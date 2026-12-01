import { describe, expect, it } from 'vitest';
import { isProtectedPath, ruleLabel, rulePatternFor } from './policy';

const DEFAULTS = ['**/.env*', '~/.ssh', '~/.aws', '**/*.pem', 'Keychains'];

describe('isProtectedPath', () => {
  it.each([
    ['.env', true],
    ['.env.local', true],
    ['config/.env.production', true],
    ['api\\.env', true],
    ['~/.ssh', true],
    ['~/.ssh/id_ed25519', true],
    ['certs/server.pem', true],
    ['Keychains/login', true],
    ['src', false],
    ['docs/environment.md', false],
    ['./src/', false],
    ['', false],
  ])('%s → %s', (path, expected) => {
    expect(isProtectedPath(path, DEFAULTS)).toBe(expected);
  });

  it('matches case-insensitively (Windows paths)', () => {
    expect(isProtectedPath('.ENV', DEFAULTS)).toBe(true);
  });

  it('follows the user’s own list', () => {
    expect(isProtectedPath('payments', ['payments'])).toBe(true);
    expect(isProtectedPath('payments/stripe.ts', ['payments'])).toBe(true);
    expect(isProtectedPath('payments', [])).toBe(false);
  });
});

describe('rulePatternFor / ruleLabel', () => {
  const base = { title: 'Post to Slack #marketing', command: null, files: [] };
  it('uses the command for commands', () => {
    expect(rulePatternFor({ ...base, kind: 'command', command: 'npm test' })).toBe('npm test');
  });
  it('uses the top folder of the first file', () => {
    const files = [{ path: 'src/checkout/Checkout.tsx' }, { path: 'lib/x.ts' }];
    expect(rulePatternFor({ ...base, kind: 'edit', files })).toBe('src/**');
    expect(rulePatternFor({ ...base, kind: 'edit', files: [{ path: 'README.md' }] })).toBe(
      'README.md',
    );
    expect(
      rulePatternFor({ ...base, kind: 'edit', files: [{ path: String.raw`.\docs\a.md` }] }),
    ).toBe('docs/**');
  });
  it('falls back to the title', () => {
    expect(rulePatternFor({ ...base, kind: 'external' })).toBe('Post to Slack #marketing');
  });
  it('labels rules by kind', () => {
    expect(ruleLabel('edit', 'src/**')).toBe('Always allow edits in src/**');
    expect(ruleLabel('command', 'npm test')).toBe('Always allow the command npm test');
    expect(ruleLabel('external', 'Post')).toBe('Always allow “Post”');
  });
});
