import { describe, expect, it } from 'vitest';
import { isProtectedPath } from './policy';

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
