import { useEffect, useState } from "react";
import { Alert } from "react-native";
import { TripPage } from "~/app/trips/[id].tsx";
import { SimButton, SimRow, SimulatorShell } from "~/components/dev/SimulatorShell.tsx";
import { SAMPLE_TRIP_ID, sampleTripPage } from "@/lib/dev/sampleTripPage";
import { TRIP_MOD_ASSIGNMENTS } from "@/lib/platform/tripMods";
import { finishMockTripOthers, setMockScorekeeping, setMockTripViewer, startMockTrip, stopMockTrip } from "~/lib/mockTripServer.ts";

/** One fictional round, with the real trip screens and an isolated in-memory server. */
function resetPractice() {
  const clock = new Date();
  const today = clock.toLocaleDateString("en-CA");
  const page = sampleTripPage({ competition: "both", players: 2, moment: { kind: "round", round: 1, phase: "before" }, seed: 1,
    predict: false, stats: false, teamColors: ["maroon", "white"], viewAs: "organizer", today, now: clock.toISOString(),
    nowLocal: `${String(clock.getHours()).padStart(2, "0")}:${String(clock.getMinutes()).padStart(2, "0")}` });
  const code = Object.keys(TRIP_MOD_ASSIGNMENTS).find((id) => TRIP_MOD_ASSIGNMENTS[id] === "maroon-masters");
  page.savedTrip.trip = { ...page.savedTrip.trip, name: "The Maroon Masters", ...(code ? { trip_code: code } : {}) };
  page.savedTrip.rounds = page.savedTrip.rounds.slice(0, 1);
  page.setupSnapshot.values = { ...page.setupSnapshot.values, dayCount: 1, roundsPerDay: { 0: 1 }, round1Stats: "off" };
  setMockScorekeeping("off");
  startMockTrip(page, true);
}

export default function TripScoringSimulator() {
  const [version, setVersion] = useState(() => { resetPractice(); return 0; });
  const [viewer, setViewer] = useState<"organizer" | "player">("organizer");
  useEffect(() => () => stopMockTrip(), []);
  const chooseViewer = (next: "organizer" | "player") => { setMockTripViewer(next === "organizer" ? 0 : 1); setViewer(next); setVersion((n) => n + 1); };
  return <SimulatorShell title="Maroon Masters scoring" ownsSafeArea controls={<>
    <SimRow label="View as" items={[["organizer", "Organizer"], ["player", "Player"]]} value={viewer} onChange={chooseViewer} />
    <SimButton label="Finish other cards" onPress={() => { finishMockTripOthers(); setVersion((n) => n + 1); }} />
    <SimButton label="Reset round" onPress={() => Alert.alert("Reset sample round?", "This clears the simulated scores and starts over.", [
      { text: "Cancel", style: "cancel" }, { text: "Reset", onPress: () => { resetPractice(); setViewer("organizer"); setVersion((n) => n + 1); } },
    ])} />
  </>}><TripPage key={version} id={SAMPLE_TRIP_ID} curtain={false} /></SimulatorShell>;
}
