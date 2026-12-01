// Settings, Claude runtime status, entitlements, metrics.
import { z } from 'zod';
import { Id, PermissionLevel, Timestamp, Usage } from './common';

/* ---------- Settings ---------- */

/** Mirrors ThemeSettings in @orqivo/ui (normalizeTheme cleans anything unexpected). */
export const ThemePrefs = z.object({
  skin: z.enum(['phoenix', 'classic']),
  mode: z.enum(['system', 'dark', 'light']),
  accent: z.string(),
  font: z.enum(['auto', 'wide', 'grotesk', 'inter']),
  radius: z.enum(['auto', 'pill', 'soft', 'sharp']),
  effects: z.enum(['auto', 'glow', 'flat']),
  headingCase: z.enum(['auto', 'upper', 'sentence']),
});
export type ThemePrefs = z.infer<typeof ThemePrefs>;

/** How Orqivo runs Claude. Default = the user's own API key. Claude.ai credentials are never collected. */
export const ConnectionMode = z.enum(['api_key', 'cloud_provider', 'claude_code_signin']);
export type ConnectionMode = z.infer<typeof ConnectionMode>;

export const Settings = z.object({
  theme: ThemePrefs,
  connection: z.object({
    mode: ConnectionMode,
    /** Masked hint only (`sk-ant-•••• 7Hq2`); the key itself lives in the OS keychain. */
    apiKeyHint: z.string().nullable(),
    provider: z.enum(['bedrock', 'vertex', 'foundry']).nullable(),
  }),
  limits: z.object({
    maxParallelSessions: z.number().int().min(1).max(10),
    stopAfterMinutes: z.number().int().min(1),
    defaultEffort: z.enum(['low', 'medium', 'high']),
    model: z.string(),
  }),
  security: z.object({
    defaultPermission: PermissionLevel,
    protectedPaths: z.array(z.string()),
    allowCommands: z.array(z.string()),
    blockCommands: z.array(z.string()),
    approvalTimeoutHours: z.number().positive(),
    stopAllPausesSchedules: z.boolean(),
    stopAllRevertsChanges: z.boolean(),
  }),
  notifications: z.object({ desktop: z.boolean(), sound: z.boolean() }),
  privacy: z.object({ usageStats: z.boolean(), crashReports: z.boolean() }),
  /** Orqivo account (mock sign-in in Phase 1, Supabase in C24). Never a Claude.ai account. */
  account: z.object({ email: z.email().nullable() }),
  /** First-run setup; the app sends the user to /onboarding until it's completed. */
  onboarding: z.object({ completedAt: Timestamp.nullable() }),
});
export type Settings = z.infer<typeof Settings>;

/** Partial update: each section may be partial. */
export const SettingsPatch = z.object({
  theme: ThemePrefs.partial().optional(),
  connection: Settings.shape.connection.partial().optional(),
  limits: Settings.shape.limits.partial().optional(),
  security: Settings.shape.security.partial().optional(),
  notifications: Settings.shape.notifications.partial().optional(),
  privacy: Settings.shape.privacy.partial().optional(),
  account: Settings.shape.account.partial().optional(),
  onboarding: Settings.shape.onboarding.partial().optional(),
});
export type SettingsPatch = z.infer<typeof SettingsPatch>;

/* ---------- System check (onboarding, Settings › Claude) ---------- */

export const SystemCheckItem = z.object({
  id: z.string(),
  label: z.string(),
  state: z.enum(['ok', 'warn', 'fail']),
  detail: z.string(),
  /** What the user can do about a warn/fail, in plain words. */
  fix: z.string().nullable(),
});
export type SystemCheckItem = z.infer<typeof SystemCheckItem>;

export const SystemCheck = z.object({
  items: z.array(SystemCheckItem),
  /** True when nothing failed (warnings are fine). */
  ready: z.boolean(),
  checkedAt: Timestamp,
});
export type SystemCheck = z.infer<typeof SystemCheck>;

/* ---------- Claude runtime (title-bar pill) ---------- */

export const RuntimeStatus = z.object({
  state: z.enum(['healthy', 'checking', 'not_signed_in', 'not_found', 'error']),
  version: z.string().nullable(),
  path: z.string().nullable(),
  lastTestMs: z.number().int().nonnegative().nullable(),
  checkedAt: Timestamp,
  message: z.string().nullable(),
});
export type RuntimeStatus = z.infer<typeof RuntimeStatus>;

/* ---------- Entitlements (§12) ---------- */

export const PlanId = z.enum(['free_beta', 'free', 'pro', 'team']);
export type PlanId = z.infer<typeof PlanId>;

export const Entitlements = z.object({
  plan: PlanId,
  cohort: z.enum(['founding', 'beta', 'paid']),
  /** Limits of the plan; null = unlimited. */
  limits: z.record(z.string(), z.number().int().nonnegative().nullable()),
  /** Local usage counters. */
  usage: z.record(z.string(), z.number().int().nonnegative()),
  /** Offline grace: the signed token is valid until then. */
  validUntil: Timestamp,
});
export type Entitlements = z.infer<typeof Entitlements>;

/* ---------- Metrics (Monitoring) ---------- */

export const MetricsRange = z.enum(['today', '7d', '30d']);
export type MetricsRange = z.infer<typeof MetricsRange>;

export const Metrics = z.object({
  range: MetricsRange,
  kpis: z.object({
    completed: z.number().int().nonnegative(),
    failed: z.number().int().nonnegative(),
    waiting: z.number().int().nonnegative(),
    total: z.number().int().nonnegative(),
  }),
  /** One row per day, oldest first. */
  perDay: z.array(
    z.object({
      day: z.string(),
      completed: z.number().int().nonnegative(),
      failed: z.number().int().nonnegative(),
      usage: Usage,
    }),
  ),
  byAgent: z.array(
    z.object({
      agentId: Id,
      tasks: z.number().int().nonnegative(),
      successRate: z.number().min(0).max(1),
    }),
  ),
  scheduledByAgent: z.array(z.object({ agentId: Id, count: z.number().int().nonnegative() })),
  /** tasks[weekday 0=Mon][hour 0–23] */
  heatmap: z.array(z.array(z.number().int().nonnegative()).length(24)).length(7),
});
export type Metrics = z.infer<typeof Metrics>;
