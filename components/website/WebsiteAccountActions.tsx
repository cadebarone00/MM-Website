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
  // Signed out: nothing up top for now (owner 2026-12-12); "Dev sign in" lives in the footer under FAQs.
  if (!signedIn) return null;
  return <span className={styles.account}>
    <a className={styles.link} href={signedIn ? "/dashboard" : "/login/email?next=%2Fdashboard"}>{signedIn ? "My Dashboard" : "Sign In"}</a>
    {signedIn && <button type="button" onClick={signOut} disabled={busy}>{busy ? "Signing out…" : "Sign Out"}</button>}
    {error && <span role="alert">Could not sign out. Try again.</span>}
  </span>;
}
