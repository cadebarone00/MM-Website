"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BalataWordmark } from "@/components/brand/BalataWordmark";
import { AppleIcon, EyeIcon, EyeOffIcon, GoogleIcon } from "@/components/dev/auth/AuthWelcomePreview";
import type { OAuthProvider } from "@/lib/auth/oauth";
import { errorOf, rememberEmail, send, useRememberedEmail } from "@/lib/account/onboardingClient";
import { START, STATUS, afterLogInPath, progressWidth } from "@/lib/account/onboardingRoutes";
import type { OnboardingStep } from "@/lib/account/onboardingApi";
import styles from "@/components/dev/auth/AuthWelcomePreview.module.css";
import frame from "@/components/dev/auth/AuthNamePreview.module.css";

/**
 * Pending accounts Phase 6: the real Welcome, Sign up and Log in screens — the approved /dev/auth designs
 * (components/dev/auth/AuthWelcomePreview.tsx, same styles) connected to the real APIs. Google / Apple buttons (Phase
 * 7C) show only for providers switched on in Supabase and post to the existing POST /api/auth/oauth with onboarding=1;
 * after the provider the account is routed by its lifecycle (/onboarding).
 */
const EMAIL = /^\S+@\S+\.\S+$/;

export function WelcomeScreen() {
  return <main className={`${styles.page} ${styles.fork}`}>
    <div className={styles.forkLogo}><BalataWordmark color="#fbf8f1" /></div>
    <div className={styles.forkButtons}>
      <Link className={styles.primary} href={START.signUp}>Sign up</Link>
      <Link className={styles.secondary} href={START.logIn}>Log in</Link>
    </div>
  </main>;
}

/** Email → the code is sent → Email Verification (the password comes after the code: owner decision 2026-11-20). An email
 *  that already has an account stays here with the message, and Continue becomes Log in (email filled in). */
export function SignUpScreen({ providers }: { providers: OAuthProvider[] }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exists, setExists] = useState(false);
  const ready = EMAIL.test(email.trim()) && !busy;

  async function signUp() {
    setBusy(true);
    setError(null);
    const sent = await send("/api/auth/signup", { email: email.trim(), next: "/onboarding" });
    setBusy(false);
    if (sent.json.code === "account_exists") { setExists(true); setError(errorOf(sent)); return; }
    if (sent.json.ok !== true) { setError(errorOf(sent)); return; }
    rememberEmail(email);
    router.push(START.verify);
  }
  function logIn() {
    rememberEmail(email);
    router.push(START.logIn);
  }

  // The first sign-up step: the small M + progress line of the steps after it at the top; everything below stays where it
  // was (owner request 2026-11-02).
  return <main className={styles.page}>
    <div className={styles.stepTop}>
      <div className={frame.logo}><BalataWordmark color="#fbf8f1" /></div>
      <div className={frame.progress} aria-hidden="true"><span style={{ width: progressWidth("sign-up") }} /></div>
    </div>
    <h1 className={`${styles.title} ${styles.signUpTitle}`}>Sign up</h1>
    <form className={styles.form} onSubmit={(e) => { e.preventDefault(); if (exists) logIn(); else if (ready) void signUp(); }}>
      <input className={styles.input} type="email" name="email" placeholder="Email" autoComplete="email" autoCapitalize="none" spellCheck={false}
        aria-label="Email" value={email} onChange={(e) => { setEmail(e.target.value); setExists(false); setError(null); }} />
      {/* Always rendered (two lines tall) so the button never moves when a message appears. */}
      <p className={`${styles.error} ${styles.signUpMessage}`} role="alert">{error}</p>
      {exists
        ? <button className={styles.primary} type="submit">Log in</button>
        : <button className={styles.primary} type="submit" disabled={!ready}>{busy ? "Sending code…" : "Continue"}</button>}
      <p className={styles.terms}>By continuing, you agree to The Maroon&apos;s Terms of Service and Privacy Policy.</p>
    </form>
    <ProviderButtons providers={providers} />
  </main>;
}

/** Email + password. Active → Play (or the allow-listed return page it came with); Pending → the first unfinished step;
 *  blocked → the account status page. */
export function LogInScreen({ notice, providers, returnTo = null }: { notice: string | null; providers: OAuthProvider[]; returnTo?: string | null }) {
  const router = useRouter();
  // Coming from Sign up's "already an account": the email typed there is filled in until they type their own.
  const remembered = useRememberedEmail();
  const [typed, setEmail] = useState<string | null>(null);
  const email = typed ?? remembered ?? "";
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ready = EMAIL.test(email.trim()) && password !== "" && !busy;

  async function logIn() {
    setBusy(true);
    setError(null);
    const sent = await send("/api/auth/login", { usernameOrEmail: email.trim(), password });
    if (sent.json.unverified) {
      // Not verified yet: send a fresh code and go to the code screen.
      rememberEmail(email);
      await send("/api/auth/resend-verification", { email: email.trim(), next: "/onboarding" });
      router.push(START.verify);
      return;
    }
    if (sent.json.ok !== true) { setError(errorOf(sent)); setBusy(false); return; }
    const resume = await send("/api/account/onboarding", undefined, "GET");
    const next = resume.json.next as OnboardingStep | null | undefined;
    router.replace(next ? afterLogInPath(next, returnTo) : STATUS);
    router.refresh();
  }

  return <main className={styles.page}>
    <div className={styles.logo}><BalataWordmark color="#fbf8f1" /></div>
    <h1 className={styles.title}>Log in</h1>
    <form className={styles.form} onSubmit={(e) => { e.preventDefault(); if (ready) void logIn(); }}>
      <input className={styles.input} type="email" placeholder="Email" autoComplete="username" autoCapitalize="none" spellCheck={false} aria-label="Email"
        value={email} onChange={(e) => setEmail(e.target.value)} />
      <LogInPassword value={password} onChange={setPassword} />
      {/* Always rendered so the button never moves when a message appears. */}
      {error ? <p className={styles.error} role="alert">{error}</p> : <p className={styles.notice} role="status">{notice}</p>}
      <button className={styles.primary} type="submit" disabled={!ready}>{busy ? "Logging in…" : "Log in"}</button>
    </form>
    <Link className={styles.forgot} href={START.forgot}>Forgot password?</Link>
    <ProviderButtons providers={providers} />
  </main>;
}

/** "or" + Continue with Google / Apple, as in the Sign up design; nothing at all when no provider is switched on. */
function ProviderButtons({ providers }: { providers: OAuthProvider[] }) {
  if (!providers.length) return null;
  return <>
    <p className={styles.or}>or</p>
    <div className={styles.form}>
      {providers.includes("google") && <ProviderForm provider="google"><GoogleIcon />Continue with Google</ProviderForm>}
      {providers.includes("apple") && <ProviderForm provider="apple"><AppleIcon />Continue with Apple</ProviderForm>}
    </div>
  </>;
}

function ProviderForm({ provider, children }: { provider: OAuthProvider; children: React.ReactNode }) {
  return <form className={styles.providerForm} method="post" action="/api/auth/oauth">
    <input type="hidden" name="provider" value={provider} />
    <input type="hidden" name="onboarding" value="1" />
    <button type="submit" className={styles.provider}>{children}</button>
  </form>;
}

/** The Log in design's own password box (placeholder + eye inside the field), not the labelled PasswordField. */
function LogInPassword({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const [shown, setShown] = useState(false);
  return <div className={styles.passwordBox}>
    <input className={styles.input} type={shown ? "text" : "password"} placeholder="Password" autoComplete="current-password" aria-label="Password"
      value={value} onChange={(e) => onChange(e.target.value)} />
    <button type="button" className={styles.eye} aria-label={shown ? "Hide password" : "Show password"} aria-pressed={shown} onClick={() => setShown(!shown)}>
      {shown ? <EyeOffIcon /> : <EyeIcon />}
    </button>
  </div>;
}
