// The design system is bundled by Vite (desktop renderer, Vitest); only MODE is read.
interface ImportMetaEnv {
  readonly MODE?: string;
}
interface ImportMeta {
  readonly env?: ImportMetaEnv;
}

// Vite/Vitest `?raw` imports (file contents as a string).
declare module '*?raw' {
  const content: string;
  export default content;
}
