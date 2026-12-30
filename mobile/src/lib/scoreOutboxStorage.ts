import { outboxFromSaved, type OutboxEntry } from "@/lib/platform/scoreOutbox";

type Store = { getItem(key: string): Promise<string | null>; setItem(key: string, value: string): Promise<void>; removeItem(key: string): Promise<void> };

/** One record per account and round, so another account on this phone never loads or sends these scores. */
export const outboxKey = (profileId: string, roundId: string) => `balata.playOutbox.v1:${encodeURIComponent(profileId)}:${encodeURIComponent(roundId)}`;

/**
 * A Play round's score outbox on the phone (owner 2026-12-30): scores wait here until the server has them, so they
 * survive no signal and closing the app. Reading never throws (a broken record reads as empty); writing does, so the
 * caller can say a score couldn't be kept.
 */
export function scoreOutboxStorage(store: Store) {
  return {
    async load(profileId: string, roundId: string, firstSeq: number): Promise<OutboxEntry[]> {
      try { return outboxFromSaved(JSON.parse((await store.getItem(outboxKey(profileId, roundId))) ?? "null"), firstSeq); } catch { return []; }
    },
    /** Replace what is saved; an empty outbox removes the record. `seq` is not saved (it is handed out again on load). */
    async save(profileId: string, roundId: string, entries: OutboxEntry[]): Promise<void> {
      if (!entries.length) { await store.removeItem(outboxKey(profileId, roundId)); return; }
      await store.setItem(outboxKey(profileId, roundId), JSON.stringify(entries.map(({ key, value, body }) => ({ key, value, body }))));
    },
  };
}
