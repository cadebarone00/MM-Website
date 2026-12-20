"use client";
// Thin React wrapper around createSaver: keeps one saver per page, re-renders on change, re-reads the server every 60 seconds.
import { useEffect, useReducer, useState } from "react";
import type { SetupBasis, TripSetupSnapshot } from "../platform/savedTripSetup.ts";
import { createSaver, rereadDue, rereadWait, type Saver, type SendReply } from "./tripSetupSaver.ts";

const REFRESH_MS = 60_000;

async function send(url: string, init?: RequestInit): Promise<SendReply> {
  const response = await fetch(url, { cache: "no-store", ...init });
  let body: SendReply["body"] = null;
  try { body = await response.json(); } catch { body = null; }
  return { status: response.status, body };
}

/**
 * `reread.run` re-reads the whole page from the server (router.refresh(): the settings, which `adopt` takes, and today's
 * scoring for the locks), once a minute and when the window is looked at again (a focus within 15 seconds of the last
 * re-read waits until the 15 seconds are up). Skipped while a save runs, after a conflict, or while `reread.paused()` (a
 * draft with unsaved changes, an open Remove or Unlock question, or an open course search).
 * `reread.run` and `reread.paused` must keep their identity across renders.
 */
export function useTripSetupSave(tripId: string, snapshot: TripSetupSnapshot, local: boolean, reread: { run: () => void; paused: () => boolean }): { values: Record<string, unknown>; basis: SetupBasis; busy: boolean; stopped: boolean; save: Saver["save"]; refresh: Saver["refresh"] } {
  const [, bump] = useReducer((n: number) => n + 1, 0);
  // The saver is created once per mount, so the page must be keyed by trip.
  const [saver] = useState(() => createSaver({ tripId, snapshot, send, local, onChange: bump }));

  // A re-run server loader hands in a new snapshot; the saver keeps it only if it is newer.
  useEffect(() => { saver.adopt(snapshot); }, [saver, snapshot]);

  const { run, paused } = reread;
  useEffect(() => {
    if (local) return;
    let last = Date.now(); // the page was just loaded
    // A focus that came too soon after the last re-read runs once the 15 seconds are up (at most one waiting).
    let later: number | null = null;
    const cancelLater = () => { if (later !== null) { window.clearTimeout(later); later = null; } };
    const tick = (kind: "timer" | "focus") => {
      if (document.visibilityState !== "visible" || saver.busy() || saver.stopped() || paused()) return;
      const now = Date.now();
      if (!rereadDue(kind, now, last)) {
        if (later === null) later = window.setTimeout(() => { later = null; tick("focus"); }, rereadWait(now, last));
        return;
      }
      last = now;
      cancelLater();
      run();
    };
    const onTimer = () => tick("timer"), onFocus = () => tick("focus");
    const timer = window.setInterval(onTimer, REFRESH_MS);
    window.addEventListener("focus", onFocus);
    return () => { window.clearInterval(timer); window.removeEventListener("focus", onFocus); cancelLater(); };
  }, [saver, local, run, paused]);

  return { values: saver.values(), basis: saver.basis(), busy: saver.busy(), stopped: saver.stopped(), save: saver.save, refresh: saver.refresh };
}
