import { useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Linking } from "react-native";
import { FullScreenMoment } from "~/components/FullScreenMoment.tsx";
import { releaseFullScreen, takeFullScreen } from "~/lib/fullScreenTurn.ts";
import { afterChoice, NUDGE_KEY, readNudge, shouldNudge } from "~/lib/notificationNudge.ts";
import { pushState, turnOnPush } from "~/lib/push.ts";

const DELAY_MS = 6000; // never right on launch, and after any announcement had its turn

/**
 * "You're missing the action" (owner request 2026-11-28, like Kalshi's): a full-screen ask to turn phone notifications on,
 * the first time they aren't on, then 7 days after "Not now" or after they were turned off, never after "No thanks"
 * (lib/notificationNudge.ts). In the house style (FullScreenMoment); never on top of an announcement (fullScreenTurn).
 * Off in iPhone Settings → the button opens the phone's settings. `preview`: shows now and remembers nothing.
 */
export function NotificationNudge({ active, preview = false, onClose }: { active: boolean; preview?: boolean; onClose?: () => void }) {
  const [open, setOpen] = useState(false);
  const [denied, setDenied] = useState(false);
  // Turning on failed (e.g. the server didn't save this phone): stay open and say so, instead of closing as if it worked.
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    if (!active) return;
    if (preview) { setOpen(true); return; }
    let live = true;
    const timer = setTimeout(() => {
      void (async () => {
        const state = await pushState().catch(() => "unsupported" as const);
        let saved: string | null = null;
        try { saved = await AsyncStorage.getItem(NUDGE_KEY); } catch { /* never asked */ }
        if (live && shouldNudge(state, readNudge(saved), Date.now()) && takeFullScreen("nudge")) { setDenied(state === "denied"); setOpen(true); }
      })();
    }, DELAY_MS);
    return () => { live = false; clearTimeout(timer); };
  }, [active, preview]);

  async function choose(choice: "later" | "never" | "on") {
    if (!preview) { try { await AsyncStorage.setItem(NUDGE_KEY, JSON.stringify(afterChoice(choice, Date.now()))); } catch { /* asks again next time */ } }
    setOpen(false);
    if (!preview) releaseFullScreen("nudge");
    onClose?.();
  }
  async function turnOn() {
    if (denied) { void Linking.openSettings(); await choose("on"); return; }
    setProblem(null);
    const answer = await turnOnPush(true);
    if (answer.state === "denied") { setDenied(true); void Linking.openSettings(); await choose("on"); return; }
    if (answer.state !== "on") { setProblem(answer.message || "Couldn't turn them on. Try again."); return; }
    await choose("on");
  }

  return (
    <FullScreenMoment visible={open} onRequestClose={() => void choose("later")} icon="bell.badge.fill"
      eyebrow="NOTIFICATIONS ARE OFF" title="You're missing the action."
      body="Birdie streaks, match swings, your turn to pick and tee times, the moment they happen."
      hint={problem ?? (denied ? "Turn them on for this app in your iPhone's Settings → Notifications." : null)}
      buttons={[
        { label: denied ? "Open Settings" : "Turn on notifications", onPress: () => void turnOn() },
        { label: "Not now", onPress: () => void choose("later") },
        { label: "No thanks, I don't want them", onPress: () => void choose("never") },
      ]} />
  );
}
