// Small policy helpers shared by the UI (to explain and lock things) and the backends (to enforce
// them). The full policy engine arrives in C20; these rules must stay identical there.

const normalize = (p: string) =>
  p
    .trim()
    .replace(/\\/g, '/')
    .replace(/^\.\/+/, '')
    .replace(/\/+$/, '');

function globToRegExp(pattern: string): RegExp {
  let re = '';
  const p = normalize(pattern);
  for (let i = 0; i < p.length; i++) {
    const ch = p[i]!;
    if (ch === '*' && p[i + 1] === '*') {
      // `**/` = any number of folders (also none); a bare `**` = anything
      if (p[i + 2] === '/') {
        re += '(?:.*/)?';
        i += 2;
      } else {
        re += '.*';
        i += 1;
      }
    } else if (ch === '*') re += '[^/]*';
    else if (ch === '?') re += '[^/]';
    else re += ch.replace(/[.+^${}()|[\]\\]/g, '\\$&');
  }
  return new RegExp(`^${re}$`, 'i');
}

/**
 * Is `path` (workspace-relative or `~/…`) a protected path, or inside one? Protected paths can never
 * be granted Read or Write, at any permission level. Patterns are globs (`.env*` anywhere, `~/.ssh`).
 */
export function isProtectedPath(path: string, patterns: readonly string[]): boolean {
  const p = normalize(path);
  if (!p) return false;
  const parts = p.split('/');
  return patterns.some((pattern) => {
    const re = globToRegExp(pattern);
    // the path itself, or any folder above it, matches
    for (let n = parts.length; n > 0; n--) if (re.test(parts.slice(0, n).join('/'))) return true;
    return false;
  });
}

/** The parts of an approval that decide what an “Always allow” rule covers. */
export interface RuleSource {
  kind: 'edit' | 'command' | 'external' | 'delete' | 'outside' | 'workflow';
  title: string;
  command: string | null;
  files: ReadonlyArray<{ path: string }>;
}

/**
 * Pattern of the rule that “Always allow” saves: the command for commands, the top folder of the
 * first file as a glob for file actions (`src/**`; a root file stays itself), else the action title.
 */
export function rulePatternFor(a: RuleSource): string {
  if (a.command) return a.command;
  const first = a.files[0]?.path ? normalize(a.files[0].path) : '';
  if (first) {
    const slash = first.indexOf('/');
    return slash > 0 ? `${first.slice(0, slash)}/**` : first;
  }
  return a.title;
}

const RULE_VERB: Record<RuleSource['kind'], string> = {
  edit: 'edits in',
  delete: 'deletes in',
  outside: 'access to',
  command: 'the command',
  external: '',
  workflow: '',
};

/** Short label for the button and the Security list, e.g. “Always allow edits in src/**”. */
export function ruleLabel(kind: RuleSource['kind'], pattern: string): string {
  const verb = RULE_VERB[kind];
  return verb ? `Always allow ${verb} ${pattern}` : `Always allow “${pattern}”`;
}
