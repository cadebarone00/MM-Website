"use client";
// Thin React wrapper around createSaver: keeps one saver per page, re-renders on change, re-reads the server every 60 seconds.
import { useEffect, useReducer, useState } from "react";
import type { SetupBasis, TripSetupSnapshot } from "../platform/savedTripSetup.ts";
import { createSaver, type Saver, type SendReply } from "./tripSetupSaver.ts";

const REFRESH_MS = 60_000;

async function send(url: string, init?: RequestInit): Promise<SendReply> {
  const response = await fetch(url, { cache: "no-store", ...init });
  let body: SendReply["body"] = null;
  try { body = await response.json(); } catch { body = null; }
  return { status: response.status, body };
}

export function useTripSetupSave(tripId: string, snapshot: TripSetupSnapshot, local: boolean): { values: Record<string, unknown>; basis: SetupBasis; busy: boolean; stopped: boolean; save: Saver["save"]; refresh: Saver["refresh"] } {
  const [, bump] = useReducer((n: number) => n + 1, 0);
  // The saver is created once per mount, so the page must be keyed by trip.
  const [saver] = useState(() => createSaver({ tripId, snapshot, send, local, onChange: bump }));

  // A re-run server loader hands in a new snapshot; the saver keeps it only if it is newer.
  useEffect(() => { saver.adopt(snapshot); }, [saver, snapshot]);

  useEffect(() => {
    if (local) return;
    const tick = () => { if (document.visibilityState === "visible" && !saver.busy() && !saver.stopped()) void saver.refresh(); };
    const timer = window.setInterval(tick, REFRESH_MS);
    window.addEventListener("focus", tick);
    return () => { window.clearInterval(timer); window.removeEventListener("focus", tick); };
  }, [saver, local]);

  return { values: saver.values(), basis: saver.basis(), busy: saver.busy(), stopped: saver.stopped(), save: saver.save, refresh: saver.refresh };
}
