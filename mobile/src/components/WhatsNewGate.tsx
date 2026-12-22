import { useEffect, useState } from "react";
import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Application from "expo-application";
import { FullScreenMoment } from "~/components/FullScreenMoment.tsx";
import { apiJson } from "~/lib/api.ts";
import { releaseFullScreen, takeFullScreen } from "~/lib/fullScreenTurn.ts";
import { whatsNewBody, whatsNewStep, whatsNewToShow, type WhatsNew } from "~/lib/whatsNew.ts";

const SEEN_KEY = "balata.whatsNewBuild";
/** Before the announcements (2.5 s), so an update's notes come first. */
const DELAY_MS = 1200;

/**
 * "What's new" after an update (owner 2026-12-21): the first open on a new build shows the lines picked for it in
 * HQ → Releases, once, in the house style. New installs skip it. See lib/whatsNew.ts.
 */
export function WhatsNewGate({ active }: { active: boolean }) {
  const [note, setNote] = useState<WhatsNew | null>(null);

  useEffect(() => {
    if (!active) return;
    let live = true;
    const timer = setTimeout(() => {
      void (async () => {
        const build = Application.nativeBuildVersion ?? null;
        const seen = await AsyncStorage.getItem(SEEN_KEY).catch(() => null);
        const step = whatsNewStep(build, seen);
        if (step.remember) await AsyncStorage.setItem(SEEN_KEY, step.remember).catch(() => {});
        if (!step.ask || !build) return;
        const platform = Platform.OS === "ios" ? "ios" : "android";
        const reply = await apiJson<{ whatsNew?: WhatsNew | null }>(`/api/app/whats-new?platform=${platform}&build=${encodeURIComponent(build)}`);
        const show = reply.ok ? whatsNewToShow(reply.body.whatsNew) : null;
        if (!live || !show || !takeFullScreen("whatsNew")) return;
        await AsyncStorage.setItem(SEEN_KEY, build).catch(() => {});
        setNote(show);
      })();
    }, DELAY_MS);
    return () => { live = false; clearTimeout(timer); };
  }, [active]);

  if (!note) return null;
  const close = () => { setNote(null); releaseFullScreen("whatsNew"); };
  return <FullScreenMoment visible eyebrow="What's new" title={note.title} body={whatsNewBody(note)} icon="sparkles" onRequestClose={close}
    buttons={[{ label: "Let's go", onPress: close }]} />;
}
