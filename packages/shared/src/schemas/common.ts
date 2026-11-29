import { z } from 'zod';

/** Entity id. Tasks use readable ids (`T-142`); everything else uses a short slug-like id. */
export const Id = z.string().min(1);

/** ISO 8601 timestamp with offset, e.g. `2026-11-29T18:02:11.000Z`. */
export const Timestamp = z.iso.datetime({ offset: true });

export const PermissionLevel = z.enum(['read_only', 'assisted', 'autonomous']);
export type PermissionLevel = z.infer<typeof PermissionLevel>;

export const FolderAccess = z.enum(['none', 'read', 'write']);
export type FolderAccess = z.infer<typeof FolderAccess>;

export const Risk = z.enum(['low', 'medium', 'high']);
export type Risk = z.infer<typeof Risk>;

/** Token use as Claude reports it. Cost is an estimate (the user's own Anthropic account pays). */
export const Usage = z.object({
  inputTokens: z.number().int().nonnegative(),
  outputTokens: z.number().int().nonnegative(),
  costUsdEstimate: z.number().nonnegative(),
});
export type Usage = z.infer<typeof Usage>;

export const FileChangeKind = z.enum(['added', 'modified', 'deleted']);

export const FileChange = z.object({
  path: z.string().min(1),
  change: FileChangeKind,
  additions: z.number().int().nonnegative(),
  deletions: z.number().int().nonnegative(),
  /** Unified diff, when there is one to show. */
  diff: z.string().optional(),
});
export type FileChange = z.infer<typeof FileChange>;
