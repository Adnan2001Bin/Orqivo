// Onboarding (template-first, wf-onboarding): steps, goals and the rules between them.
import type { PermissionLevel, Settings, Template } from '@orqivo/shared';

export const STEPS = [
  { id: 1, label: 'Account' },
  { id: 2, label: 'Connect Claude' },
  { id: 3, label: 'Pick a team' },
  { id: 4, label: 'Folder & permissions' },
] as const;
export type StepId = (typeof STEPS)[number]['id'];

export type GoalId = Template['category'];

export interface Goal {
  id: GoalId;
  title: string;
  blurb: string;
  /** Suggested first task, editable before start. */
  firstPrompt: string;
}

/** The six goal cards, in wireframe order. Each maps to a team template of that category. */
export const GOALS: readonly Goal[] = [
  {
    id: 'development',
    title: 'Build software',
    blurb: 'Dev, reviewer, tester, docs',
    firstPrompt: 'Explain my project structure and list the 3 most useful first improvements.',
  },
  {
    id: 'marketing',
    title: 'Write & market content',
    blurb: 'Research, writer, SEO, editor',
    firstPrompt: 'Read my content folder and suggest 5 article ideas for next month.',
  },
  {
    id: 'research',
    title: 'Research topics',
    blurb: 'Researcher + summarizer',
    firstPrompt: 'Summarize what is in this folder and list the open questions.',
  },
  {
    id: 'business',
    title: 'Run my business',
    blurb: 'Assistant, reports, inbox',
    firstPrompt: 'Look through this folder and draft a one-page status report.',
  },
  {
    id: 'files',
    title: 'Organize files',
    blurb: 'File organizer + archivist',
    firstPrompt: 'Suggest a cleaner folder structure for these files. Don’t move anything yet.',
  },
  {
    id: 'personal',
    title: 'Personal assistant',
    blurb: 'Everyday tasks & notes',
    firstPrompt: 'Read my notes and make a short to-do list for this week.',
  },
];

export const isGoal = (v: unknown): v is GoalId => GOALS.some((g) => g.id === v);

/** The team installed for a goal: the featured team of that category, else the first one. */
export function teamFor(templates: readonly Template[], goal: GoalId): Template | null {
  const teams = templates.filter((t) => t.kind === 'team' && t.category === goal && !t.premium);
  return teams.find((t) => t.featured) ?? teams[0] ?? null;
}

/**
 * The furthest step the user may be on: each step needs the one before it done. A URL that skips
 * ahead (or a reload) lands on the first unfinished step instead.
 */
export function maxStep(settings: Settings, goal: GoalId | undefined): StepId {
  if (!settings.account.email) return 1;
  if (!settings.connection.apiKeyHint) return 2;
  if (!goal) return 3;
  return 4;
}

/** Every agent starts at the default level (Read-only); the user raises them on purpose. */
export function initialLevels(
  team: Template,
  defaultLevel: PermissionLevel,
): Record<string, PermissionLevel> {
  return Object.fromEntries(team.manifest.agents.map((a) => [a.key, defaultLevel]));
}

/** The template's suggested level for every agent (applied only when the user clicks for it). */
export function suggestedLevels(team: Template): Record<string, PermissionLevel> {
  return Object.fromEntries(team.manifest.agents.map((a) => [a.key, a.permissionLevel]));
}

/** True when every agent is at the template's suggestion. */
export function matchesSuggestions(team: Template, levels: Record<string, PermissionLevel>) {
  return team.manifest.agents.every((a) => levels[a.key] === a.permissionLevel);
}

/** Levels above the default that the user chose: listed before install. */
export function raisedAgents(
  team: Template,
  levels: Record<string, PermissionLevel>,
  defaultLevel: PermissionLevel,
): string[] {
  return team.manifest.agents.filter((a) => levels[a.key] !== defaultLevel).map((a) => a.name);
}

/** Basic shape check for the Orqivo account email (the server checks it for real in C24). */
export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
