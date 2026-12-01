// @orqivo/shared: the contract between screens and the backend: domain schemas (zod), the
// OrqivoClient interface and entitlements. Used by the mock (Phase 1) and the real core (Phase 2).

/** Product name, shown in the UI and in window titles. */
export const APP_NAME = 'Orqivo';

export * from './schemas/common';
export * from './schemas/work';
export * from './schemas/automation';
export * from './schemas/knowledge';
export * from './schemas/system';
export * from './entitlements';
export * from './policy';
export * from './connection';
export * from './client';
