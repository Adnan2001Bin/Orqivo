import { describe, expect, it } from 'vitest';
import { apiKeyProblem, maskApiKey } from './connection';

const GOOD = `sk-ant-api03-${'a1B2_c3-D4'.repeat(5)}`;

describe('apiKeyProblem', () => {
  it('accepts a well-formed Anthropic API key (spaces around it are trimmed)', () => {
    expect(apiKeyProblem(GOOD)).toBeNull();
    expect(apiKeyProblem(`  ${GOOD}\n`)).toBeNull();
  });

  it('explains empty, foreign, cut-off and spaced keys', () => {
    expect(apiKeyProblem('')).toMatch(/paste/i);
    expect(apiKeyProblem('sk-proj-abc')).toMatch(/start with/i);
    expect(apiKeyProblem('sk-ant-api03-short')).toMatch(/cut off/i);
    expect(apiKeyProblem('sk-ant-api03 abc')).toMatch(/no spaces/i);
  });

  it('refuses Claude subscription tokens (session keys, OAuth tokens): never accepted', () => {
    for (const prefix of ['sk-ant-sid01-', 'sk-ant-oat01-', 'sk-ant-ort01-']) {
      expect(apiKeyProblem(prefix + 'x'.repeat(60))).toMatch(/sign-in token/i);
    }
  });
});

describe('maskApiKey', () => {
  it('keeps only the last 4 characters', () => {
    const hint = maskApiKey(GOOD);
    expect(hint).toBe(`sk-ant-•••• ${GOOD.slice(-4)}`);
    expect(hint).not.toContain(GOOD.slice(7, 20));
  });
});
