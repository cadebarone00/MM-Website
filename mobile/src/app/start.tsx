import { router } from "expo-router";
import { WelcomeView } from "~/components/auth/WelcomeView.tsx";
import { useAuth } from "~/lib/auth.tsx";
import { useLightStatusBar } from "~/lib/statusBar.ts";

/** Welcome (owner 2026-12-21, quiet luxury): see WelcomeView. The sign-up simulator shows the same screen. */
export default function Welcome() {
  useLightStatusBar();
  const { notice } = useAuth();
  return <WelcomeView ineligibleNotice={notice === "ineligible"} onLogIn={() => router.push("/start/log-in")} onSignUp={() => router.push("/start/sign-up")} />;
}
