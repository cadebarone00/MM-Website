/** Account and event scoped drafts for scoring transports with server-side version checks. */
export type ScoreDraftScope = { accountId: string; mode: "play" | "league" | "tourney"; eventId: string; roundId: string };
export type ScoreDraft<T> = { id: string; key: string; baseVersion: number; value: T; status: "pending" | "conflict" | "rejected"; serverVersion?: number; serverValue?: T };
export type ScoreDraftStore<T> = { read(scope: ScoreDraftScope): Promise<ScoreDraft<T>[]>; write(scope: ScoreDraftScope, drafts: ScoreDraft<T>[]): Promise<void> };
export type ScoreDraftResult<T> = { id: string; status: "applied" | "duplicate" | "conflict" | "rejected"; serverVersion?: number; serverValue?: T };

/**
 * Serializes all disk/network operations. The transport must enforce the supplied version and op id atomically.
 * A failed or ambiguous request keeps its draft; an account mismatch never sends it.
 */
export function durableScoreDrafts<T>(options: { scope: ScoreDraftScope; store: ScoreDraftStore<T>; actor: () => Promise<string | null>; send: (draft: ScoreDraft<T>) => Promise<ScoreDraftResult<T> | null> }) {
  let drafts: ScoreDraft<T>[] = [];
  let loaded = false, storageFailed = false;
  let tail: Promise<void> = Promise.resolve();
  const run = (work: () => Promise<void>) => { const task = tail.then(work); tail = task.catch(() => {}); return task; };
  const requireReady = () => { if (!loaded || storageFailed) throw new Error("Scoring drafts are not available"); };
  const save = async (next: ScoreDraft<T>[]) => { try { await options.store.write(options.scope, next); drafts = next; } catch (error) { storageFailed = true; throw error; } };
  return {
    load: () => run(async () => { loaded = false; if (await options.actor() !== options.scope.accountId) throw new Error("Wrong account"); try { drafts = await options.store.read(options.scope); loaded = true; } catch (error) { storageFailed = true; throw error; } }),
    edit: (draft: ScoreDraft<T>) => run(async () => { requireReady(); if (await options.actor() !== options.scope.accountId) throw new Error("Wrong account"); const previous = drafts.find(item => item.key === draft.key); if (!draft.id || !draft.key || draft.status !== "pending" || !Number.isSafeInteger(draft.baseVersion) || draft.baseVersion < 0 || drafts.some(item => item.id === draft.id) || (previous && previous.status !== "pending")) throw new Error("Invalid or unresolved draft"); await save([...drafts.filter(item => item.key !== draft.key), { ...draft, baseVersion: previous?.baseVersion ?? draft.baseVersion }]); }),
    sync: () => run(async () => {
      requireReady();
      if (await options.actor() !== options.scope.accountId) throw new Error("Wrong account");
      for (const draft of [...drafts]) {
        if (draft.status !== "pending") continue;
        if (await options.actor() !== options.scope.accountId) throw new Error("Wrong account");
        const result = await options.send(draft);
        if (await options.actor() !== options.scope.accountId) throw new Error("Wrong account");
        if (!result || result.id !== draft.id || !["applied", "duplicate", "conflict", "rejected"].includes(result.status)) break;
        if (result.status === "applied" || result.status === "duplicate") await save(drafts.filter(item => item.id !== draft.id));
        else if (result.status === "rejected") await save(drafts.map(item => item.id === draft.id ? { ...item, status: "rejected" } : item));
        else {
          if (!Number.isSafeInteger(result.serverVersion) || result.serverVersion! < 0 || result.serverValue === undefined) break;
          await save(drafts.map(item => item.id === draft.id ? { ...item, status: "conflict", serverVersion: result.serverVersion, serverValue: result.serverValue } : item));
        }
      }
    }),
    resolve: (key: string, choice: "saved" | "mine", newId?: string) => run(async () => {
      requireReady();
      if (await options.actor() !== options.scope.accountId) throw new Error("Wrong account");
      const draft = drafts.find(item => item.key === key);
      if (!draft || draft.status === "pending") throw new Error("No conflict to resolve");
      if (choice === "saved") { await save(drafts.filter(item => item.key !== key)); return; }
      if (draft.status !== "conflict" || draft.serverVersion === undefined || !newId || drafts.some(item => item.id === newId)) throw new Error("Cannot retry this draft");
      await save(drafts.map(item => item.key === key ? { id: newId, key, baseVersion: draft.serverVersion!, value: draft.value, status: "pending" } : item));
    }),
    list: () => drafts.map(item => ({ ...item })),
    blocked: () => !loaded || storageFailed || drafts.length > 0,
  };
}
