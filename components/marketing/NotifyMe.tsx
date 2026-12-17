"use client";

import { useId, useState, type FormEvent } from "react";
import styles from "./MarketingWebsite.module.css";
import { OPT_IN_WORDING } from "@/lib/website/emailList";

/** "Notify me" box (top of the hero, owner 2026-12-12) (project_specs.md "Public coming soon website"): saves an email for launch news. */
export function NotifyMe({ placement = "download" }: { placement?: "hero" | "download" }) {
  // Open by default (owner 2026-12-16); NEXT_PUBLIC_WAITLIST_OPEN=off at build time hides it.
  return process.env.NEXT_PUBLIC_WAITLIST_OPEN !== "off" ? <NotifyMeBox placement={placement} /> : null;
}

function NotifyMeBox({ placement }: { placement: "hero" | "download" }) {
  const hero = placement === "hero";
  const inputId = useId(); // two of these boxes can now be on one page (hero + the invite card)
  const [email, setEmail] = useState("");
  const [emailList, setEmailList] = useState(false); // unticked by default: list emails only with a clear yes (owner 2026-12-17)
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    setState("busy"); setMessage("");
    try {
      const res = await fetch("/api/launch-interest", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, emailList }) });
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
    <label className={`${styles.notifyConsent} ${hero ? styles.notifyHero : ""}`}>
      <input suppressHydrationWarning type="checkbox" checked={emailList} onChange={(e) => setEmailList(e.target.checked)} />
      <span>{OPT_IN_WORDING}</span>
    </label>
    <p className={`${styles.notifyNote} ${hero ? styles.notifyHero : ""}`} role={state === "error" ? "alert" : undefined}>{message}</p>
  </>;
}
