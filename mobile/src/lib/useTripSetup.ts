import { useCallback, useEffect, useRef, useState } from "react";
import * as Crypto from "expo-crypto";
import { apiRaw } from "./api.ts";

/**
 * Trip Settings in the app (project_specs.md Golf Trips part 2g): the trip's saved settings, and `write(field, value)` for
 * the organizer. Each write reads the latest settings from /api/golf-trips/<trip>/setup, changes that one field and saves
 * it back with the revision it read (one write at a time), so a change made on another device is never overwritten — a
 * refusal says so and shows the latest. Values travel in the website's saved format (Sets as { $set: [...] }).
 */
export function useTripSetup(tripId: string, initial: Record<string, unknown>) {
  const [values, setValues] = useState<Record<string, unknown>>(initial);
  const [status, setStatus] = useState<{ text: string; failed: boolean } | null>(null);
  const queue = useRef(Promise.resolve());
  const path = `/api/golf-trips/${encodeURIComponent(tripId)}/setup`;
  // Opening Settings reads the latest saved settings (in their saved format) straight away.
  useEffect(() => {
    if (!tripId) return; // read only (not the organizer): nothing to load or save
    let live = true;
    void apiRaw<{ values?: Record<string, unknown> }>(path).then((r) => { if (live && r.status === 200 && r.body?.values) setValues(r.body.values); });
    return () => { live = false; };
  }, [path]);

  /** Saves several settings in ONE save (e.g. a whole round: Golf Schedule → Save round). The promise says whether it saved. */
  const writeMany = useCallback((patch: Record<string, unknown>): Promise<boolean> => {
    setValues((v) => ({ ...v, ...patch }));
    let saved = false;
    queue.current = queue.current.then(async () => {
      setStatus({ text: "Saving…", failed: false });
      const latest = await apiRaw<{ values?: Record<string, unknown>; revision?: number; error?: string }>(path);
      if (latest.status !== 200 || !latest.body?.values || !Number.isInteger(latest.body.revision)) {
        setStatus({ text: latest.status === 0 ? "You're offline. That setting wasn't saved." : latest.body?.error ?? "Couldn't load the trip's settings.", failed: true }); return;
      }
      const next = { ...latest.body.values, ...patch };
      const reply = await apiRaw<{ ok?: boolean; error?: string }>(path, { method: "PUT", body: { values: next, revision: latest.body.revision, writeId: Crypto.randomUUID() } });
      if (reply.status === 200 && reply.body?.ok) { saved = true; setValues(next); setStatus({ text: "Saved", failed: false }); return; }
      setValues(latest.body.values);
      setStatus({ text: reply.status === 409 ? "Settings changed on another device. Showing the latest — try again." : reply.status === 403 ? reply.body?.error ?? "Only the organizer can change trip settings." : reply.body?.error ?? "Couldn't save that setting.", failed: true });
    });
    return queue.current.then(() => saved);
  }, [path]);

  /** Saves one setting. The promise says whether it saved. */
  const write = useCallback((field: string, value: unknown): Promise<boolean> => writeMany({ [field]: value }), [writeMany]);

  return { values, write, writeMany, status };
}
