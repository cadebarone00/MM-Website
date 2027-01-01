import { useCallback, useEffect, useRef, useState } from "react";
import * as Crypto from "expo-crypto";
import { rebaseTripSetting } from "@/lib/platform/rebaseTripSettings";
import { hasManualTeamPlacements } from "@/lib/platform/teamDraftPicks";
import { apiRaw } from "./api.ts";

/**
 * Trip Settings in the app (project_specs.md Golf Trips part 2g): the trip's saved settings, and `write(field, value)` for
 * the organizer. Each save reads the latest settings from /api/golf-trips/<trip>/setup, changes only the fields that were
 * edited and saves it back with the revision it read (one save at a time), so a change made on another device is never
 * overwritten — a refusal says so. Values travel in the website's saved format (Sets as { $set: [...] }).
 *
 * `manualSave` (Trip Settings, owner 2026-11-30): writes only change what's on screen; nothing is sent until `save()`
 * (the Save button). `dirty` says there are unsaved changes; `discard()` puts the saved settings back.
 * Without it (☰ Golf Schedule) every write saves straight away, as before.
 */
export function useTripSetup(tripId: string, initial: Record<string, unknown>, options: { manualSave?: boolean } = {}) {
  const manual = options.manualSave === true;
  const [values, setValues] = useState<Record<string, unknown>>(initial);
  const [status, setStatus] = useState<{ text: string; failed: boolean } | null>(null);
  /** Why the last save was refused, in the server's words; null = it saved, or the server was not reached. */
  const problem = useRef<string | null>(null);
  const lastProblem = useCallback(() => problem.current, []);
  const [dirty, setDirty] = useState(false);
  const saved = useRef<Record<string, unknown>>(initial);
  const pending = useRef<Record<string, unknown>>({});
  const queue = useRef(Promise.resolve());
  const path = `/api/golf-trips/${encodeURIComponent(tripId)}/setup`;
  const changed = () => Object.keys(pending.current).some((k) => JSON.stringify(pending.current[k]) !== JSON.stringify(saved.current[k]));
  // Opening Settings reads the latest saved settings (in their saved format) straight away.
  useEffect(() => {
    if (!tripId) return; // read only (not the organizer): nothing to load or save
    let live = true;
    void apiRaw<{ values?: Record<string, unknown> }>(path).then((r) => {
      if (!live || r.status !== 200 || !r.body?.values) return;
      saved.current = r.body.values;
      setValues({ ...r.body.values, ...pending.current }); // keeps anything already edited on screen
      setDirty(changed());
    });
    return () => { live = false; };
  }, [path]);

  /**
   * Reads the saved settings again, after something outside this hook saved some (Team Selection's teams area saves each
   * move straight away). Unsaved edits on screen are kept.
   */
  const refresh = useCallback(async () => {
    if (!tripId) return;
    const r = await apiRaw<{ values?: Record<string, unknown> }>(path);
    if (r.status !== 200 || !r.body?.values) return;
    saved.current = r.body.values;
    setValues({ ...r.body.values, ...pending.current });
    setDirty(changed());
  }, [path, tripId]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Sends a patch: read the latest, apply the patch, save with that revision. The promise says whether it saved. */
  const send = useCallback((given: Record<string, unknown> | ((latest: Record<string, unknown>) => Record<string, unknown> | null)): Promise<boolean> => {
    let ok = false;
    queue.current = queue.current.then(async () => {
      setStatus({ text: "Saving…", failed: false });
      problem.current = null;
      const latest = await apiRaw<{ values?: Record<string, unknown>; revision?: number; error?: string }>(path);
      if (latest.status !== 200 || !latest.body?.values || !Number.isInteger(latest.body.revision)) {
        setStatus({ text: latest.status === 0 ? "You're offline. Your changes weren't saved." : latest.body?.error ?? "Couldn't load the trip's settings.", failed: true }); return;
      }
      const patch = typeof given === "function" ? given(latest.body.values) : given;
      if (!patch) return;
      const next = { ...latest.body.values, ...patch };
      const reply = await apiRaw<{ ok?: boolean; error?: string }>(path, { method: "PUT", body: { values: next, revision: latest.body.revision, writeId: Crypto.randomUUID() } });
      if (reply.status === 200 && reply.body?.ok) {
        ok = true;
        if (patch.teamSelection === "Draft" && Array.isArray(patch.submittedTeams) && patch.submittedTeams.length === 0) {
          delete pending.current.teamPicks;
          delete pending.current.submittedTeams;
        }
        // Rebase pending map edits onto immediate saves to preserve other round entries.
        for (const key of Object.keys(patch)) {
          const staged = pending.current[key];
          if (staged !== undefined && staged !== patch[key]) pending.current[key] = rebaseTripSetting(staged, saved.current[key], next[key]);
        }
        saved.current = next;
        for (const key of Object.keys(patch)) if (pending.current[key] === patch[key]) delete pending.current[key];
        setValues({ ...next, ...pending.current }); setDirty(changed());
        setStatus({ text: "Saved", failed: false }); return;
      }
      // Manual save keeps your edits on screen so you can try again; auto save shows the latest.
      if (!manual) setValues(latest.body.values);
      // The server's own reason (owner 2026-12-31: "a round that has opened for scoring keeps its date" was showing as "check your connection").
      problem.current = reply.status === 0 ? null : reply.body?.error ?? null;
      setStatus({ text: reply.status === 409 ? "Settings changed on another device. Try saving again." : reply.status === 403 ? reply.body?.error ?? "Only the organizer can change trip settings." : reply.body?.error ?? "Couldn't save your changes.", failed: true });
    });
    return queue.current.then(() => ok);
  }, [path, manual]);

  /** Changes several settings at once (manual save: on screen only, until Save). The promise says whether it saved. */
  const writeMany = useCallback((patch: Record<string, unknown>): Promise<boolean> => {
    setValues((v) => ({ ...v, ...patch }));
    if (!manual) return send(patch);
    pending.current = { ...pending.current, ...patch };
    setDirty(changed());
    setStatus(null);
    return Promise.resolve(true);
  }, [send, manual]);

  /** Changes one setting. */
  const write = useCallback((field: string, value: unknown): Promise<boolean> => writeMany({ [field]: value }), [writeMany]);

  /** Manual save: sends every unsaved change in one save. True when there was nothing to save or it saved. */
  const hasManualPicks = (v: Record<string, unknown>) => hasManualTeamPlacements({ teamPicks: v.teamPicks });
  const needsDraftConfirmation = values.teamSelection === "Draft" && ((saved.current.teamSelection !== "Draft" && (hasManualTeamPlacements(saved.current) || hasManualTeamPlacements(values))) || hasManualPicks(saved.current) || hasManualPicks(values));
  const save = useCallback(async (confirmedDraftReset = false): Promise<boolean> => {
    if (!changed()) { pending.current = {}; setDirty(false); return true; }
    const staged = { ...pending.current };
    return send(latest => {
      const target = { ...latest, ...staged };
      const switching = target.teamSelection === "Draft" && (latest.teamSelection !== "Draft" || hasManualPicks(latest) || hasManualPicks(target));
      const hasPlayers = hasManualTeamPlacements(latest) || hasManualTeamPlacements(target);
      if (switching && hasPlayers && !confirmedDraftReset) {
        saved.current = latest;
        setValues({ ...latest, ...pending.current });
        setStatus({ text: "Teams changed. Review your team draft and save again to confirm removing players.", failed: true });
        return null;
      }
      return switching && hasPlayers ? { ...staged, teamSelection: "Draft", teamPicks: {}, submittedTeams: [] } : staged;
    });
  }, [send]);

  /** Manual save: drops the unsaved changes and shows the saved settings again. */
  const discard = useCallback(() => {
    pending.current = {};
    setValues(saved.current); setDirty(false); setStatus(null);
  }, []);

  /**
   * Saves straight away (even with manual save) a patch built from the latest saved settings, leaving every other
   * unsaved change alone. Trip Settings -> Team Competition's per-round Save (owner 2026-12-01): only that round.
   */
  const saveWith = useCallback((build: (latest: Record<string, unknown>) => Record<string, unknown> | null): Promise<boolean> => send(build), [send]);

  return { values, write, writeMany, status, dirty, save, discard, saveWith, needsDraftConfirmation, refresh, lastProblem };
}
