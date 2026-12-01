// Claude connection helpers shared by the UI (inline checks) and the backends (enforcement).
// Non-negotiable (CLAUDE.md): Orqivo takes the user's own Anthropic API key. It never collects,
// stores or proxies Claude.ai credentials or Claude subscription session/OAuth tokens.

/** Prefixes of Claude subscription tokens (claude.ai session keys, Claude Code OAuth tokens). */
const SUBSCRIPTION_TOKEN_PREFIXES = ['sk-ant-sid', 'sk-ant-oat', 'sk-ant-ort'];

const API_KEY_RE = /^sk-ant-[A-Za-z0-9_-]{32,}$/;

/**
 * Why a pasted API key can't be used, or null when its format is fine. Checks only the format;
 * whether Anthropic accepts the key is the verify step.
 */
export function apiKeyProblem(raw: string): string | null {
  const key = raw.trim();
  if (!key) return 'Paste your Anthropic API key.';
  if (/\s/.test(key)) return 'An API key has no spaces. Check that you copied the whole key.';
  if (SUBSCRIPTION_TOKEN_PREFIXES.some((p) => key.toLowerCase().startsWith(p)))
    return 'This is a Claude sign-in token, not an API key. Orqivo never accepts these. Create an API key in the Anthropic Console.';
  if (!key.startsWith('sk-ant-'))
    return 'Anthropic API keys start with “sk-ant-”. Create one in the Anthropic Console.';
  if (!API_KEY_RE.test(key)) return 'This key looks cut off. Copy it again from the Console.';
  return null;
}

/** What Orqivo keeps to show which key is connected: never the key itself. */
export function maskApiKey(raw: string): string {
  return `sk-ant-•••• ${raw.trim().slice(-4)}`;
}
