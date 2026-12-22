"use client";

import { signOutWebsite } from "@/lib/website/signOut";
import { useState } from "react";
import styles from "./WebsiteAccountActions.module.css";

export function WebsiteAccountActions({ signedIn }: { signedIn: boolean }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [confirming, setConfirming] = useState(false); // false = icon only; true = shows "Sign Out"
  async function signOut() {
    setBusy(true); setError(false);
    try {
      window.location.replace(await signOutWebsite());
    } catch { setError(true); setBusy(false); }
  }
  // Signed out: one Sign In button.
  if (!signedIn) return <span className={styles.account}>
    <a className={styles.link} href="/login/email?next=%2Fdashboard">Sign In</a>
  </span>;
  return <span className={styles.account}>
    <a className={styles.link} href="/dashboard">My Clubhouse</a>
    {confirming
      ? <button type="button" className={styles.signOut} onClick={signOut} disabled={busy}>{busy ? "Signing out…" : "Sign Out"}</button>
      : <button type="button" className={styles.iconBtn} onClick={() => setConfirming(true)} aria-label="Sign out">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="M16 17l5-5-5-5" /><path d="M21 12H9" /></svg>
      </button>}
    {error && <span role="alert">Could not sign out. Try again.</span>}
  </span>;
}
