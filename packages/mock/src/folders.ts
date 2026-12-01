// A small fake file system for the folder picker (onboarding, Add folder). The real app uses the
// native folder dialog and scans the chosen folder (C21).
import type { FolderListing } from '@orqivo/shared';

export const MOCK_HOME = 'C:\\Users\\me';

type Tree = { [name: string]: Tree };

const TREE: Tree = {
  projects: {
    'furniture-shop': {
      '.git': {},
      '.env': {},
      src: { checkout: {}, components: {}, lib: {}, store: {} },
      api: { routes: {}, models: {} },
      tests: {},
      docs: {},
      public: {},
    },
    'crm-saas': { '.git': {}, client: {}, server: {}, tests: {} },
    blog: { '.git': {}, content: { posts: {}, drafts: {} }, scripts: {} },
  },
  Documents: { Notes: {}, Invoices: { '2026': {} }, Research: {} },
  Desktop: {},
  Downloads: {},
};

const SEP = '\\';

function split(path: string): string[] | null {
  const norm = path.replace(/\//g, SEP).replace(/\\+$/, '');
  if (norm.toLowerCase() === MOCK_HOME.toLowerCase()) return [];
  const prefix = MOCK_HOME + SEP;
  if (!norm.toLowerCase().startsWith(prefix.toLowerCase())) return null;
  return norm.slice(prefix.length).split(SEP).filter(Boolean);
}

function nodeAt(path: string): Tree | null {
  const parts = split(path);
  if (!parts) return null;
  let node: Tree = TREE;
  for (const p of parts) {
    const key = Object.keys(node).find((k) => k.toLowerCase() === p.toLowerCase());
    if (key === undefined) return null;
    node = node[key]!;
  }
  return node;
}

/** One level of the fake tree; null when the path doesn't exist. */
export function listFolder(path = MOCK_HOME): FolderListing | null {
  const node = nodeAt(path);
  if (!node) return null;
  const parts = split(path)!;
  const here = [MOCK_HOME, ...parts].join(SEP);
  return {
    path: here,
    parent: parts.length ? [MOCK_HOME, ...parts.slice(0, -1)].join(SEP) : null,
    entries: Object.keys(node)
      .sort((a, b) => Number(a.startsWith('.')) - Number(b.startsWith('.')) || a.localeCompare(b))
      .map((name) => ({
        name,
        path: here + SEP + name,
        hasChildren: Object.keys(node[name]!).length > 0,
      })),
  };
}

/** Top-level folders of a workspace root, as the scan would find them (root `.git` excluded). */
export function scanFolder(path: string): { folders: string[]; git: boolean; fileCount: number } {
  const node = nodeAt(path);
  if (!node) return { folders: [], git: false, fileCount: 0 };
  const names = Object.keys(node);
  const count = (t: Tree): number => Object.values(t).reduce((n, child) => n + 1 + count(child), 0);
  return {
    folders: names.filter((n) => n !== '.git'),
    git: names.includes('.git'),
    fileCount: 24 + count(node) * 37,
  };
}

export function folderName(path: string): string {
  return (
    path
      .replace(/[\\/]+$/, '')
      .split(/[\\/]/)
      .pop() || path
  );
}
