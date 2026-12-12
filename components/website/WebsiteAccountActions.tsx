"use client";

import { signOutWebsite } from "@/lib/website/signOut";
import { useState } from "react";
import styles from "./WebsiteAccountActions.module.css";

export function WebsiteAccountActions({ signedIn }: { signedIn: boolean }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  async function signOut() {
    setBusy(true); setError(false);
    try {
      window.location.replace(await signOutWebsite());
    } catch { setError(true); setBusy(false); }
  }
  return <span className={styles.account}>
    <a className={styles.link} href={signedIn ? "/dashboard" : "/login/email?next=%2Fdashboard"}>{signedIn ? "My Dashboard" : "Sign In"}</a>
    {!signedIn && <span className={styles.note}>Sign in is for admins right now. The app is coming soon.</span>}
    {signedIn && <button type="button" onClick={signOut} disabled={busy}>{busy ? "Signing out…" : "Sign Out"}</button>}
    {error && <span role="alert">Could not sign out. Try again.</span>}
  </span>;
}
