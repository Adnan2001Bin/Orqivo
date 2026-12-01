import { DEFAULT_SETTINGS, seedDb } from '@orqivo/mock';
import type { Settings } from '@orqivo/shared';
import { describe, expect, it } from 'vitest';
import {
  GOALS,
  initialLevels,
  isEmail,
  matchesSuggestions,
  maxStep,
  raisedAgents,
  suggestedLevels,
  teamFor,
} from './onboarding-logic';

const templates = seedDb(Date.parse('2026-11-30T10:00:00.000Z')).templates;

const settings = (patch: { email?: string | null; hint?: string | null }): Settings => ({
  ...DEFAULT_SETTINGS,
  account: { email: patch.email ?? null },
  connection: { ...DEFAULT_SETTINGS.connection, apiKeyHint: patch.hint ?? null },
});

describe('onboarding logic', () => {
  it('every goal maps to a free team template of its category', () => {
    for (const g of GOALS) {
      const team = teamFor(templates, g.id);
      expect(team, g.id).not.toBeNull();
      expect(team!.kind).toBe('team');
      expect(team!.category).toBe(g.id);
    }
    expect(teamFor(templates, 'development')!.name).toBe('Full-Stack Dev Team');
  });

  it('maxStep: each step needs the one before it', () => {
    expect(maxStep(settings({}), 'development')).toBe(1);
    expect(maxStep(settings({ email: 'a@b.co' }), 'development')).toBe(2);
    expect(maxStep(settings({ email: 'a@b.co', hint: 'sk-ant-•••• 1234' }), undefined)).toBe(3);
    expect(maxStep(settings({ email: 'a@b.co', hint: 'sk-ant-•••• 1234' }), 'files')).toBe(4);
  });

  it('levels start at the default; raised agents are listed', () => {
    const team = teamFor(templates, 'development')!;
    const levels = initialLevels(team, 'read_only');
    expect(Object.values(levels)).toEqual(['read_only', 'read_only', 'read_only', 'read_only']);
    expect(raisedAgents(team, levels, 'read_only')).toEqual([]);
    expect(raisedAgents(team, { ...levels, tester: 'assisted' }, 'read_only')).toEqual(['Tester']);
  });

  it('template suggestions: only on request, and detectable', () => {
    const team = teamFor(templates, 'development')!;
    const start = initialLevels(team, 'read_only');
    expect(matchesSuggestions(team, start)).toBe(false);
    const suggested = suggestedLevels(team);
    expect(suggested).toEqual({
      dev: 'assisted',
      reviewer: 'read_only',
      tester: 'assisted',
      docs: 'read_only',
    });
    expect(matchesSuggestions(team, suggested)).toBe(true);
    expect(raisedAgents(team, suggested, 'read_only')).toEqual(['Dev Assistant', 'Tester']);
  });

  it('isEmail', () => {
    expect(isEmail('name@example.com')).toBe(true);
    expect(isEmail(' name@example.com ')).toBe(true);
    expect(isEmail('name@example')).toBe(false);
    expect(isEmail('nope')).toBe(false);
  });
});
