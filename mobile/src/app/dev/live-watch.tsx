import { useMemo } from "react";
import { sampleTripPage } from "@/lib/dev/sampleTripPage";
import { spectatorTrip, type WatchView } from "@/lib/platform/watchView";
import { WatchScreen } from "~/components/live/WatchScreen.tsx";

/**
 * Dev only (Building blocks → Balata Live watch screen): the real watch screen with a made-up trip in Round 2, passed
 * through the same stripping the server does (spectatorTrip). Nothing is loaded; the TV box says it plays on real events.
 */
export default function LiveWatchSimulator() {
  const sample = useMemo((): WatchView => {
    const clock = new Date();
    const page = sampleTripPage({ competition: "both", players: 8, moment: { kind: "round", round: 2, phase: "live" }, seed: 7, predict: false, stats: true,
      teamColors: [null, null], viewAs: "player", today: clock.toLocaleDateString("en-CA"), now: clock.toISOString() });
    const trip = { ...spectatorTrip(page.savedTrip, page.scoring?.scoring ?? null, page.setupSnapshot, "watch-WSAMPL"), place: "Pinehurst, NC" };
    return { kind: "trip", trip };
  }, []);
  return <WatchScreen code="WSAMPL" sample={sample} />;
}
