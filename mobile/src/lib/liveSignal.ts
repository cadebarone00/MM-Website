import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { useFocusEffect } from "expo-router";
import { SIGNAL_EVENTS, type SignalEvent, type SignalTarget } from "@/lib/platform/liveSignals";
import { supabase } from "./supabase.ts";

/**
 * "Look again" signals from the server (docs/architecture/scaling.md). One live connection per channel name, shared
 * by every screen listening to it: opened by the first listener, closed with the last. A channel listens for every
 * signal name at once, because Supabase wants them all before it connects.
 */
type Listener = (payload: unknown) => void;
type Hub = { close: () => void; listeners: Map<SignalEvent, Set<Listener>>; connected: boolean; watchers: Set<(connected: boolean) => void> };
const hubs = new Map<string, Hub>();

function openHub(name: string): Hub {
  const hub: Hub = { close: () => undefined, listeners: new Map(SIGNAL_EVENTS.map((e) => [e, new Set<Listener>()])), connected: false, watchers: new Set() };
  const setConnected = (connected: boolean) => {
    if (hub.connected === connected) return;
    hub.connected = connected;
    for (const w of hub.watchers) w(connected);
  };
  try {
    let channel = supabase.channel(name);
    for (const e of SIGNAL_EVENTS) channel = channel.on("broadcast", { event: e }, (message) => { for (const l of hub.listeners.get(e) ?? []) l(message.payload); });
    // Supabase reconnects on its own; until it's back, screens check on their old (fast) timer.
    channel.subscribe((status) => setConnected(status === "SUBSCRIBED"));
    hub.close = () => { void supabase.removeChannel(channel); };
  } catch { /* no connection: screens keep their old timer */ }
  return hub;
}

/** Listens for `event` on `channel`; `onConnected` hears whether the connection is up. Returns the stop function. */
export function listenSignal(channel: string, event: SignalEvent, listener: Listener, onConnected?: (connected: boolean) => void): () => void {
  let hub = hubs.get(channel);
  if (!hub) { hub = openHub(channel); hubs.set(channel, hub); }
  const set = hub.listeners.get(event)!;
  set.add(listener);
  if (onConnected) { hub.watchers.add(onConnected); onConnected(hub.connected); }
  return () => {
    set.delete(listener);
    if (onConnected) hub.watchers.delete(onConnected);
    const current = hubs.get(channel);
    if (current && [...current.listeners.values()].every((s) => s.size === 0)) { hubs.delete(channel); current.close(); }
  };
}

/**
 * Calls `onSignal(payload)` whenever the server sends this signal. Returns true while the connection is up, so the
 * screen can slow its own timer down to the safety check (checkEveryMs). `target` null = nothing to listen to.
 */
export function useLiveSignal(target: SignalTarget | null, onSignal: (payload: unknown) => void): boolean {
  const latest = useRef(onSignal);
  latest.current = onSignal;
  const [connected, setConnected] = useState(false);
  const channel = target?.channel ?? null;
  const event = target?.event ?? null;
  useEffect(() => {
    if (!channel || !event) { setConnected(false); return; }
    // A burst of signals (a scorekeeper entering 4 players' scores) becomes one look-again; skipped in the background.
    let soon: ReturnType<typeof setTimeout> | null = null;
    let last: unknown;
    const stop = listenSignal(channel, event, (payload) => {
      last = payload;
      if (soon || AppState.currentState !== "active") return;
      soon = setTimeout(() => { soon = null; latest.current(last); }, SIGNAL_GATHER_MS);
    }, setConnected);
    return () => { stop(); if (soon) clearTimeout(soon); };
  }, [channel, event]);
  return connected && channel !== null;
}

/** The secret personal channel name the server sent (inbox / invites), only if it looks like one. */
const PERSONAL_CHANNEL = /^inbox:[0-9a-f]{32}$/;
export const personalChannelFrom = (value: unknown): string | null => typeof value === "string" && PERSONAL_CHANNEL.test(value) ? value : null;

/** Signals this close together count as one look-again. */
export const SIGNAL_GATHER_MS = 400;

/**
 * Loads now and then every `everyMs` while the screen is open and the app is in front; stops in the background and
 * loads again on coming back (docs/architecture/scaling.md rule 5). `enabled` false = nothing to load.
 */
export function useCheckWhileOpen(load: () => unknown, everyMs: number, enabled = true): void {
  useFocusEffect(useCallback(() => {
    if (!enabled) return;
    let timer: ReturnType<typeof setInterval> | null = null;
    const start = () => { if (!timer) { void load(); timer = setInterval(() => void load(), everyMs); } };
    const stop = () => { if (timer) { clearInterval(timer); timer = null; } };
    start();
    const sub = AppState.addEventListener("change", (next) => next === "active" ? start() : stop());
    return () => { stop(); sub.remove(); };
  }, [load, everyMs, enabled]));
}
