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
