import { useState } from "react";
import { router } from "expo-router";
import { WelcomeView } from "~/components/auth/WelcomeView.tsx";
import { useAuth } from "~/lib/auth.tsx";
import { signInWithProvider, useSocialProviders, type Provider } from "~/lib/socialSignIn.ts";
import { useLightStatusBar } from "~/lib/statusBar.ts";

/**
 * Welcome (owner 2026-12-21, quiet luxury): see WelcomeView. The sign-up simulator shows the same screen. Continue with
 * Apple / Google (spec 2026-12-21-app-apple-google-sign-in-design.md) show only when the phone can and Supabase has them
 * on; once signed in, the app moves on by itself (new people to setup, everyone else to Play). Backing out says nothing.
 */
export default function Welcome() {
  useLightStatusBar();
  const { notice, refreshStep } = useAuth();
  const providers = useSocialProviders();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function continueWith(provider: Provider) {
    if (busy) return;
    setBusy(true); setError(null);
    const { result } = await signInWithProvider(provider);
    if (result === "ok") await refreshStep();
    else if (result !== "cancelled") setError("We couldn't sign you in. Try again.");
    setBusy(false);
  }

  return <WelcomeView ineligibleNotice={notice === "ineligible"} onLogIn={() => router.push("/start/log-in")} onSignUp={() => router.push("/start/sign-up")}
    onApple={providers.apple ? () => void continueWith("apple") : undefined} onGoogle={providers.google ? () => void continueWith("google") : undefined}
    busy={busy} error={error} />;
}
