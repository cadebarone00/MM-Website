"use client";

import { useId, useState, type FormEvent } from "react";
import styles from "./MarketingWebsite.module.css";

/** "Notify me" box (top of the hero, owner 2026-12-12) (project_specs.md "Public coming soon website"): saves an email for launch news. */
export function NotifyMe({ placement = "download" }: { placement?: "hero" | "download" }) {
  // Hidden until the waitlist is approved (owner 2026-12-15): set NEXT_PUBLIC_WAITLIST_OPEN=on at build time to show it again.
  return process.env.NEXT_PUBLIC_WAITLIST_OPEN === "on" ? <NotifyMeBox placement={placement} /> : null;
}

function NotifyMeBox({ placement }: { placement: "hero" | "download" }) {
  const hero = placement === "hero";
  const inputId = useId(); // two of these boxes can now be on one page (hero + the invite card)
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    setState("busy"); setMessage("");
    try {
      const res = await fetch("/api/launch-interest", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) });
      const body = await res.json().catch(() => ({}));
      if (res.ok) { setState("done"); setMessage("You're on the list. We'll let you know when Balata is out."); return; }
      setState("error"); setMessage(typeof body.error === "string" ? body.error : "Something went wrong. Try again.");
    } catch {
      setState("error"); setMessage("Something went wrong. Try again.");
    }
  }

  if (state === "done") return <p className={`${styles.notifyNote} ${hero ? styles.notifyHero : ""}`} role="status">{message}</p>;
  return <>
    {hero && <p className={styles.notifyAsk}>Want more information about the release?</p>}
    <form className={`${styles.notify} ${hero ? styles.notifyHero : ""}`} onSubmit={submit}>
      <label htmlFor={inputId} className="sr-only">Your email</label>
      <input suppressHydrationWarning id={inputId} type="email" required maxLength={320} autoComplete="email" placeholder="Your email" value={email} onChange={(e) => setEmail(e.target.value)} />
      <button suppressHydrationWarning type="submit" disabled={state === "busy"}>{state === "busy" ? "Saving…" : "Notify me"}</button>
    </form>
    <p className={`${styles.notifyNote} ${hero ? styles.notifyHero : ""}`} role={state === "error" ? "alert" : undefined}>{message}</p>
  </>;
}
