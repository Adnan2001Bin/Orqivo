// Gate in one place, decide later (docs/ARCHITECTURE.html §12). Every gated feature asks
// can(feature). Today the plan is free_beta: everything on. Safety is never gated.
import type { Entitlements, PlanId } from './schemas/system';

/** Feature keys. Add a key here before gating anything with it. */
export const FEATURES = [
  'agents',
  'workspaces',
  'approvals',
  'memory',
  'templates',
  'integrations',
  'workflows.manual',
  'workflows.schedule',
  'workflows.events',
  'monitoring',
  'history.long',
  'sync',
  'cloud_runners',
  'team',
  'templates.premium',
  'mobile_remote',
] as const;
export type Feature = (typeof FEATURES)[number] | SafetyFeature;

/** Never paywalled (CLAUDE.md non-negotiables): always allowed on every plan. */
export const SAFETY_FEATURES = [
  'permissions',
  'approvals.center',
  'stop_all',
  'protected_paths',
  'audit_log',
] as const;
export type SafetyFeature = (typeof SAFETY_FEATURES)[number];

export interface PlanDef {
  features: '*' | readonly Feature[];
  /** null = unlimited. */
  limits: Readonly<Record<string, number | null>>;
}

export const PLANS: Record<PlanId, PlanDef> = {
  free_beta: { features: '*', limits: {} },
  free: {
    features: [
      'agents',
      'workspaces',
      'approvals',
      'memory',
      'templates',
      'integrations',
      'workflows.manual',
      'workflows.schedule',
      'monitoring',
    ],
    limits: { activeSchedules: 3, historyDays: 30 },
  },
  pro: { features: '*', limits: { historyDays: 365 } },
  team: { features: '*', limits: { historyDays: 365 } },
};

/** Which usage counter each limit is checked against. */
const LIMIT_FOR_FEATURE: Partial<Record<Feature, string>> = {
  'workflows.schedule': 'activeSchedules',
};

/**
 * May the user use this feature right now? Safety features are always true.
 * `adding` = check whether one more would still fit the limit (e.g. enabling another schedule).
 */
export function can(
  ent: Pick<Entitlements, 'plan' | 'usage'>,
  feature: Feature,
  adding = false,
): boolean {
  if ((SAFETY_FEATURES as readonly string[]).includes(feature)) return true;
  const plan = PLANS[ent.plan];
  if (plan.features !== '*' && !plan.features.includes(feature)) return false;
  const limitKey = LIMIT_FOR_FEATURE[feature];
  if (!limitKey) return true;
  const limit = plan.limits[limitKey];
  if (limit === undefined || limit === null) return true;
  const used = ent.usage[limitKey] ?? 0;
  return adding ? used + 1 <= limit : used <= limit;
}

/** Entitlements as the cloud would sign them for a plan (mock + defaults). */
export function limitsFor(plan: PlanId): Record<string, number | null> {
  return { ...PLANS[plan].limits };
}
