// Memory (§9), integrations / MCP servers, templates (marketplace + onboarding).
import { z } from 'zod';
import { Id, PermissionLevel, Timestamp } from './common';

/* ---------- Memory ---------- */

export const MemoryScope = z.enum(['global', 'workspace', 'agent']);
export type MemoryScope = z.infer<typeof MemoryScope>;

export const MemoryInput = z.object({
  id: Id.optional(),
  scope: MemoryScope,
  /** Required for workspace scope. */
  workspaceId: Id.nullable(),
  /** Required for agent scope. */
  agentId: Id.nullable(),
  content: z.string().min(1),
  pinned: z.boolean(),
  /** `suggested` = proposed by an agent, waiting for the user. */
  status: z.enum(['saved', 'suggested']),
});
export type MemoryInput = z.infer<typeof MemoryInput>;

export const Memory = MemoryInput.extend({
  id: Id,
  source: z.discriminatedUnion('kind', [
    z.object({ kind: z.literal('user') }),
    z.object({ kind: z.literal('task'), taskId: Id, agentId: Id }),
  ]),
  createdAt: Timestamp,
  updatedAt: Timestamp,
});
export type Memory = z.infer<typeof Memory>;

export const MemoryFilter = z.object({
  scope: MemoryScope.optional(),
  workspaceId: Id.optional(),
  agentId: Id.optional(),
  status: z.enum(['saved', 'suggested']).optional(),
});
export type MemoryFilter = z.infer<typeof MemoryFilter>;

/* ---------- Integrations / MCP servers ---------- */

export const IntegrationAuth = z.enum(['local', 'oauth2', 'api_key', 'custom']);
export const IntegrationStatus = z.enum([
  'builtin',
  'connected',
  'needs_setup',
  'expired',
  'error',
]);
export type IntegrationStatus = z.infer<typeof IntegrationStatus>;

export const Integration = z.object({
  id: Id,
  name: z.string(),
  description: z.string(),
  category: z.enum(['local', 'dev', 'productivity', 'communication', 'data', 'custom']),
  /** Icon key for the UI (lucide name). */
  icon: z.string(),
  auth: IntegrationAuth,
  status: IntegrationStatus,
  tools: z.array(
    z.object({ id: Id, name: z.string(), description: z.string(), risky: z.boolean() }),
  ),
  triggers: z.array(z.object({ id: Id, name: z.string() })),
  /** Agents that use it (derived). */
  usedByAgentIds: z.array(Id),
  /** stdio command or URL for custom servers; secrets are keychain refs, never values. */
  command: z.string().nullable(),
});
export type Integration = z.infer<typeof Integration>;

/* ---------- Templates ---------- */

export const TemplateAgent = z.object({
  key: z.string(),
  name: z.string(),
  role: z.string(),
  instructions: z.string(),
  permissionLevel: PermissionLevel,
  integrationIds: z.array(Id),
  allowCommands: z.array(z.string()),
  tags: z.array(z.string()),
});
export type TemplateAgent = z.infer<typeof TemplateAgent>;

export const Template = z.object({
  id: Id,
  name: z.string(),
  kind: z.enum(['team', 'agent', 'workflow']),
  category: z.enum(['development', 'marketing', 'research', 'business', 'personal', 'files']),
  description: z.string(),
  author: z.enum(['Orqivo', 'Community', 'Creator']),
  installs: z.number().int().nonnegative(),
  /** Paid templates arrive in a later phase; nothing is charged in the beta. */
  premium: z.boolean(),
  featured: z.boolean(),
  manifest: z.object({
    agents: z.array(TemplateAgent),
    workflows: z.array(z.object({ name: z.string(), trigger: z.enum(['manual', 'schedule']) })),
    requiredIntegrationIds: z.array(Id),
    /** Plain-language summary shown before install (“nothing is granted silently”). */
    permissionsSummary: z.string(),
  }),
});
export type Template = z.infer<typeof Template>;

export const InstallTemplateInput = z.object({
  templateId: Id,
  workspaceId: Id,
  /** Agent keys to install; all when omitted. */
  agentKeys: z.array(z.string()).optional(),
  /**
   * Level per agent key, as the user confirmed it before install. Agents not listed get the
   * template's suggestion (the marketplace shows it); onboarding sends every key, Read-only first.
   */
  permissionLevels: z.record(z.string(), PermissionLevel).optional(),
});
export type InstallTemplateInput = z.infer<typeof InstallTemplateInput>;
