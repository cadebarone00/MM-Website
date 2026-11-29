/**
 * Live Activity S3: tiny signals between screens and useMyLiveActivity, with no imports so tests can load the screens'
 * code. `nudgeMyLiveActivity()` = a score was just saved / a card submitted, check the island now.
 * `simulatorOwnsIsland` = the Golf tab simulator's "Start the real one on my phone" is using the island; the real round
 * leaves it alone until End.
 */
const listeners = new Set<() => void>();

export function onLiveActivityNudge(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function nudgeMyLiveActivity(): void {
  for (const listener of listeners) listener();
}

let simulator = false;
export const simulatorOwnsIsland = () => simulator;
export function setSimulatorOwnsIsland(on: boolean): void {
  simulator = on;
  if (!on) nudgeMyLiveActivity();
}

/**
 * Start round prompt (spec "Start round"): the server says my group's Start round screen is due. An open trip page for
 * that trip shows it itself (returns true); otherwise the app opens that trip with the screen.
 */
type PromptListener = (tripId: string) => boolean;
const promptListeners = new Set<PromptListener>();
export function onStartPrompt(listener: PromptListener): () => void {
  promptListeners.add(listener);
  return () => { promptListeners.delete(listener); };
}
export function showStartPrompt(tripId: string): boolean {
  for (const listener of promptListeners) if (listener(tripId)) return true;
  return false;
}
