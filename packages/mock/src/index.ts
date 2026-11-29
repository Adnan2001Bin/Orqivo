// @orqivo/mock: MockClient (implements OrqivoClient from @orqivo/shared) and the scenario engine the
// Phase 1 prototype runs on. Screens never import this; they get the client from ClientProvider.
export {
  MockClient,
  MockError,
  DEFAULT_STORAGE_KEY,
  type MockClientOptions,
  type MockControls,
  type Speed,
} from './client';
export { VirtualClock } from './clock';
export { memoryStorage, browserStorage, type StorageLike } from './storage';
export { seedDb, DEFAULT_SETTINGS } from './seed';
export { SCENARIOS, S1_PROMPT, type ScenarioInfo } from './scenarios';
