import { useState } from "react";
import { router } from "expo-router";
import { SimButton, SimRow, SimulatorShell } from "~/components/dev/SimulatorShell.tsx";
import { TripArrival } from "~/components/trips/TripArrival.tsx";
import type { ArrivalPhase, ArrivalView } from "~/lib/tripArrival.ts";
import { TripModContext } from "~/lib/tripModContext.ts";

/** Made-up Maroon Masters data for each moment (owner-approved mockup, 2026-12-22). */
const SAMPLES: Record<ArrivalPhase, ArrivalView> = {
  before: { title: "The Maroon Masters", year: "2027", place: "Palm Springs", dates: "Jan 6 to 9", phase: "before",
    countdown: { days: 14, label: "days to the first tee" }, round: null, teams: null, champion: null,
    rows: [["Round 1", "PGA West Stadium"], ["Your team", "Pine"]] },
  day: { title: "The Maroon Masters", year: "2027", place: "Palm Springs", dates: "Jan 6 to 9", phase: "day", countdown: null,
    round: { label: "ROUND 2 OF 4", course: "La Quinta Mountain", teeTime: "8:10 AM" },
    teams: { left: { name: "Pine", points: "8½" }, right: { name: "Sand", points: "6½" }, leader: "left" }, champion: null,
    rows: [["Your match", "Match 3, Best Ball"], ["With", "Cam"], ["Against", "Pete and Jack"], ["Weather", "Sunny, wind 5 mph"]] },
  after: { title: "The Maroon Masters", year: "2027", place: "Palm Springs", dates: "Final", phase: "after", countdown: null, round: null,
    teams: { left: { name: "Pine", points: "10½" }, right: { name: "Sand", points: "7½" }, leader: "left" }, champion: "Pine",
    rows: [["Your team", "Pine"]] },
};

/**
 * The Arrival simulator (project_specs.md "The Arrival"): the real Arrival page in each moment of the trip, in the Maroon
 * Masters mod or plain Balata green. "Enter the Clubhouse" (or swipe up) shows it leaving; Show again brings it back.
 */
export default function ArrivalSim() {
  const [phase, setPhase] = useState<ArrivalPhase>("day");
  const [maroon, setMaroon] = useState(true);
  const [run, setRun] = useState(0);
  const [shown, setShown] = useState(true);
  return (
    <SimulatorShell title="Arrival simulator" ownsSafeArea controls={<>
      <SimRow label="Moment" items={[["before", "Before"], ["day", "Round day"], ["after", "After"]]} value={phase} onChange={(p) => { setPhase(p); setShown(true); setRun((n) => n + 1); }} />
      <SimRow label="Look" items={[[true, "Maroon Masters"], [false, "Balata"]]} value={maroon} onChange={(m) => { setMaroon(m); setShown(true); setRun((n) => n + 1); }} />
      <SimButton label="Show again" onPress={() => { setShown(true); setRun((n) => n + 1); }} />
      <SimButton label="Close simulator" onPress={() => router.back()} />
    </>}>
      <TripModContext.Provider value={maroon}>
        {shown && <TripArrival key={run} view={SAMPLES[phase]} onEnter={() => setShown(false)} />}
      </TripModContext.Provider>
    </SimulatorShell>
  );
}
