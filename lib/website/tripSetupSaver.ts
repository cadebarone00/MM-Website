// The save machinery for the website trip page: one object of settings, saved with PUT /api/golf-trips/<id>/setup. Plain TypeScript, no React.
import { readSetupSaveReply, type SetupSaveOutcome } from "../platform/setupSaveReply.ts";
import { setupDecode, setupEncode, type SetupBasis, type TripSetupSnapshot } from "../platform/savedTripSetup.ts";

type Values = Record<string, unknown>;
export type SendReply = { status: number; body: (NonNullable<Parameters<typeof readSetupSaveReply>[1]> & Partial<TripSetupSnapshot>) | null };
export type Send = (url: string, init?: RequestInit) => Promise<SendReply>;

export type Saver = {
  values(): Values; revision(): number; basis(): SetupBasis; busy(): boolean; stopped(): boolean;
  /** Builds a patch from the latest values and saves latest + patch. A second call while one is running returns { kind: "busy" }. */
  save(build: (latest: Values) => Values | null): Promise<SetupSaveOutcome | { kind: "busy" } | { kind: "nothing" }>;
  /** Re-reads the server. Skipped while saving. Returns true when the values changed. */
  refresh(): Promise<boolean>;
  /** Takes a snapshot only if its revision is higher than the one held. Returns true when taken. */
  adopt(snapshot: TripSetupSnapshot): boolean;
};

/** A window focus re-reads only this long after the last re-read, so quick alt-tabbing doesn't ask the server each time. */
export const FOCUS_REREAD_FLOOR_MS = 15_000;

/** How many ms until a focus re-read is allowed again (`floorMs` after the last re-read); 0 = allowed now. */
export function rereadWait(now: number, last: number, floorMs: number = FOCUS_REREAD_FLOOR_MS): number {
  return Math.max(0, last + floorMs - now);
}

/** Whether a re-read may run now: the minute timer always; a window focus only 15 seconds or more after the last one. */
export function rereadDue(kind: "timer" | "focus", now: number, last: number): boolean {
  return kind === "timer" || rereadWait(now, last) === 0;
}

const decode = (values: unknown): Values => JSON.parse(JSON.stringify(values), setupDecode);
const encode = (value: unknown): string => JSON.stringify(value, setupEncode);

export function createSaver(opts: { tripId: string; snapshot: TripSetupSnapshot; send: Send; local?: boolean; onChange: () => void }): Saver {
  const url = `/api/golf-trips/${opts.tripId}/setup`;
  let values = decode(opts.snapshot.values);
  let revision = opts.snapshot.revision;
  let basis = opts.snapshot.basis;
  let running = false;
  let stopped = false;
  let conflictMessage = "";
  let generation = 0; // bumped whenever a save starts or a snapshot is taken, so a slower read can tell it is out of date

  const take = (next: TripSetupSnapshot): boolean => {
    const nextValues = decode(next.values);
    const changed = next.revision !== revision || encode(nextValues) !== encode(values);
    generation++;
    values = nextValues; revision = next.revision; basis = next.basis;
    if (changed) opts.onChange();
    return changed;
  };

  return {
    values: () => values,
    revision: () => revision,
    basis: () => basis,
    busy: () => running,
    stopped: () => stopped,
    async save(build) {
      if (stopped) return { kind: "conflict", message: conflictMessage };
      if (running) return { kind: "busy" };
      const patch = build(values);
      if (!patch) return { kind: "nothing" };
      const next = { ...values, ...patch };
      if (opts.local) {
        values = next; revision += 1;
        opts.onChange();
        return { kind: "saved", revision };
      }
      running = true;
      generation++;
      opts.onChange();
      let outcome: SetupSaveOutcome;
      try {
        const body = JSON.stringify({ values: next, revision, writeId: crypto.randomUUID() }, setupEncode);
        const reply = await opts.send(url, { method: "PUT", headers: { "Content-Type": "application/json" }, body });
        outcome = readSetupSaveReply(reply.status, reply.body);
      } catch {
        outcome = readSetupSaveReply(0, null);
      }
      running = false;
      if (outcome.kind === "saved") { values = next; revision = outcome.revision; }
      else if (outcome.kind === "conflict") { stopped = true; conflictMessage = outcome.message; }
      opts.onChange();
      return outcome;
    },
    async refresh() {
      if (opts.local || running || stopped) return false;
      try {
        const started = generation;
        const reply = await opts.send(url, { cache: "no-store" });
        if (reply.status !== 200 || !reply.body || typeof reply.body.revision !== "number" || !reply.body.values || !reply.body.basis) return false;
        // A save or newer snapshot may have come in while the read was in flight; this read is older than that.
        if (running || generation !== started || reply.body.revision < revision) return false;
        return take(reply.body as TripSetupSnapshot);
      } catch {
        return false;
      }
    },
    adopt(snapshot) {
      if (running || snapshot.revision <= revision) return false;
      take(snapshot);
      return true;
    },
  };
}
