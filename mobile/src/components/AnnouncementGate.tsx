import { useEffect, useState } from "react";
import { router } from "expo-router";
import { Linking } from "react-native";
import type { AppAnnouncement } from "@/lib/announcements/announcements";
import { FullScreenMoment } from "~/components/FullScreenMoment.tsx";
import { apiJson } from "~/lib/api.ts";
import { turnOnPush } from "~/lib/push.ts";
import { releaseFullScreen, takeFullScreen } from "~/lib/fullScreenTurn.ts";
import { pushRoute } from "~/lib/pushRoutes.ts";

const DELAY_MS = 2500;

/**
 * Announcements (project_specs.md "Feature: Announcements"): when the tabs open, the ones I should see now come from the
 * server and show one at a time in the house style (FullScreenMoment). Each is marked seen as it shows. Buttons close,
 * open an https link, or open an app page (the same mapping as notification taps). `preview` shows one made-up
 * announcement and remembers nothing (Building blocks → Notifications).
 */
export function AnnouncementGate({ active, preview, onClose }: { active: boolean; preview?: AppAnnouncement; onClose?: () => void }) {
  const [queue, setQueue] = useState<AppAnnouncement[]>([]);

  useEffect(() => {
    if (!active) return;
    if (preview) { setQueue([preview]); return; }
    let live = true;
    const timer = setTimeout(() => {
      void apiJson<{ announcements?: AppAnnouncement[] }>("/api/app/announcements").then((r) => {
        if (!live || !r.ok || !r.body.announcements?.length || !takeFullScreen("announcement")) return;
        setQueue(r.body.announcements);
      });
    }, DELAY_MS);
    return () => { live = false; clearTimeout(timer); };
  }, [active, preview]);

  const current = queue[0] ?? null;
  useEffect(() => {
    if (current && !preview) void apiJson("/api/app/announcements/seen", { method: "POST", body: { id: current.id } });
  }, [current, preview]);

  const next = () => setQueue((q) => {
    const rest = q.slice(1);
    if (!rest.length) { if (!preview) releaseFullScreen("announcement"); onClose?.(); }
    return rest;
  });
  if (!current) return null;
  return (
    <FullScreenMoment visible eyebrow={current.eyebrow} title={current.title} body={current.body} icon={current.icon} imageUrl={current.imageUrl} onRequestClose={next}
      buttons={current.buttons.map((b) => ({
        label: b.label,
        onPress: () => {
          next();
          if (b.action === "link" && b.target) void Linking.openURL(b.target);
          if (b.action === "screen" && b.target) router.push(pushRoute(b.target));
          // Turn on notifications: the phone asks the first time; if they were turned off before, open iPhone Settings.
          if (b.action === "notifications") void turnOnPush(true).then((answer) => { if (answer.state === "denied") void Linking.openSettings(); });
        },
      }))} />
  );
}
