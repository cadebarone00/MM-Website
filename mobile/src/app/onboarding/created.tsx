import { useState } from "react";
import { CreatedView } from "~/components/auth/CreatedView.tsx";
import { useAuth } from "~/lib/auth.tsx";
import { useLightStatusBar } from "~/lib/statusBar.ts";

/**
 * Profile Created! (website ProfileCreatedScreen): the M grows in while the phone buzzes, then the words and Let's go.
 * Let's go asks the server again: the account is Active, so the app opens Play. Claude's call: the M fades and grows in
 * instead of the website's hand-drawn line (the screenshot pass can match it).
 */
export default function Created() {
  useLightStatusBar();
  const { refreshStep } = useAuth();
  const [busy, setBusy] = useState(false);

  async function go() {
    setBusy(true);
    await refreshStep(); // "play" → the tabs open by themselves
    setBusy(false);
  }

  return <CreatedView onGo={() => void go()} busy={busy} />;
}
