"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { followCountLabel } from "@/lib/platform/liveFollows";
import styles from "./FollowButton.module.css";

type State = { following: boolean; count: number; signedIn: boolean; member: boolean };

/**
 * Balata Live → Follow (project_specs.md "Balata Live — Follow", owner 2026-12-16). Following needs an account: signed out,
 * tapping Follow saves nothing and shows "Create an account to follow". Hidden for the event's own members, a Private
 * event, or before live_follows.sql is run.
 */
export function FollowButton({ code }: { code: string }) {
  const [state, setState] = useState<State | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [askAccount, setAskAccount] = useState(false);
  useEffect(() => {
    let current = true;
    void fetch(`/api/watch/${encodeURIComponent(code)}/follow`, { cache: "no-store" }).then((r) => r.json()).then((reply) => {
      if (current && reply?.ok) setState(reply as State);
    }).catch(() => {});
    return () => { current = false; };
  }, [code]);
  if (!state || state.member) return null;
  const toggle = async () => {
    if (!state.signedIn) { setAskAccount(true); return; }
    setBusy(true);
    setNote("");
    const reply = await fetch(`/api/watch/${encodeURIComponent(code)}/follow`, { method: state.following ? "DELETE" : "POST" })
      .then((r) => r.json()).catch(() => null) as ({ ok: boolean; error?: string } & Partial<State>) | null;
    setBusy(false);
    if (reply?.ok) setState(reply as State);
    else setNote(reply?.error ?? "Couldn't follow. Try again.");
  };
  const count = followCountLabel(state.count);
  return <div className={styles.wrap}>
    <button type="button" className={styles.button} aria-pressed={state.following} disabled={busy} onClick={() => void toggle()}>
      {state.following ? "Following" : "Follow"}{count && <span className={styles.count}>{count}</span>}
    </button>
    {askAccount && !state.signedIn && <Link href="/signup" prefetch={false} className={styles.nudge}>Create an account to follow</Link>}
    {!!note && <p className={styles.note} role="status">{note}</p>}
  </div>;
}
