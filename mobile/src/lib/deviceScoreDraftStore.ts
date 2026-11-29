import type { ScoreDraft, ScoreDraftScope, ScoreDraftStore } from "./durableScoreDrafts.ts";
type DeviceStore = { getItem(key: string): Promise<string | null>; setItem(key: string, value: string): Promise<void> };
const keyFor = (scope: ScoreDraftScope) => `balata.scoreDraft.v1:${[scope.accountId, scope.mode, scope.eventId, scope.roundId].map(encodeURIComponent).join(":")}`;

/** Reject corrupt or wrong-scope data rather than dropping unsent scores. */
export function deviceScoreDraftStore<T>(device: DeviceStore, validValue: (value: unknown) => value is T): ScoreDraftStore<T> {
  return {
    async read(scope) {
      const raw = await device.getItem(keyFor(scope));
      if (raw === null) return [];
      const data: unknown = JSON.parse(raw);
      if (!data || typeof data !== "object") throw new Error("Invalid score draft storage");
      const envelope = data as { scope?: ScoreDraftScope; drafts?: unknown };
      if (!envelope.scope || keyFor(envelope.scope) !== keyFor(scope) || !Array.isArray(envelope.drafts)) throw new Error("Score draft scope mismatch");
      const ids = new Set<string>(), keys = new Set<string>();
      for (const entry of envelope.drafts) {
        const item = entry as Partial<ScoreDraft<T>> | null;
        if (!item || typeof item.id !== "string" || !item.id || ids.has(item.id) || typeof item.key !== "string" || !item.key || keys.has(item.key) || !Number.isSafeInteger(item.baseVersion) || item.baseVersion! < 0 || !validValue(item.value) || !["pending", "conflict", "rejected"].includes(item.status ?? "")) throw new Error("Invalid saved score draft");
        if (item.status === "conflict" && (!Number.isSafeInteger(item.serverVersion) || item.serverVersion! < 0 || !validValue(item.serverValue))) throw new Error("Invalid saved score conflict");
        ids.add(item.id); keys.add(item.key);
      }
      return envelope.drafts as ScoreDraft<T>[];
    },
    async write(scope, drafts) { await device.setItem(keyFor(scope), JSON.stringify({ scope, drafts })); },
  };
}
