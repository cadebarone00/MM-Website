/** Tracks outstanding League edits and preserves failures until that same entry is saved. */
export function leagueSaveTracker() {
  let next = 0;
  const pending = new Map<number, string>();
  const failures = new Map<string, string>();
  return {
    start(key: string): number { const id = ++next; pending.set(id, key); return id; },
    finish(id: number, message: string | null): void {
      const key = pending.get(id);
      if (!key) return;
      pending.delete(id);
      if (message) failures.set(key, message); else failures.delete(key);
    },
    blocked(): boolean { return pending.size > 0 || failures.size > 0; },
    message(): string | null { return failures.values().next().value ?? (pending.size ? "Waiting for score changes to save." : null); },
  };
}
