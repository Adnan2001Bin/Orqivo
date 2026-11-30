// The agent opened last from the table (or just created): its row stays highlighted when you come
// back to Agents, so you can find your place. In memory only; a restart clears it.
let current: string | null = null;

export const lastOpenedAgent = {
  get: (): string | null => current,
  set: (id: string | null): void => {
    current = id;
  },
};
