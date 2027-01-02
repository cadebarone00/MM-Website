import { useState } from "react";
import { Alert } from "react-native";
import { StartRoundPage, type StartRoundKind } from "~/components/round/StartRoundPage.tsx";
import { SimRow, SimulatorShell } from "~/components/dev/SimulatorShell.tsx";
import { sampleStartRoundData } from "~/lib/startRoundData.ts";
import { TripStartRound } from "~/components/trips/TripStartRound.tsx";
import { TripModContext } from "~/lib/tripModContext.ts";
import type { StartRoundView } from "@/lib/platform/startRoundView";
import type { GolfBox } from "@/lib/platform/golfBox";
import { router } from "expo-router";

/**
 * Dev only (Building blocks → Simulators → Start Round page, project_specs.md "Start Round page", owner 2026-12-07): the
 * REAL Start Round page on made-up events, so every version can be seen: Play / Trip / Tourney / League × stroke or
 * match play × attesting on (shows who you're marking) or off. Start Round does nothing here.
 */
type SampleKind = StartRoundKind | "masters";
const KINDS: [SampleKind, string][] = [["play", "Play"], ["trip", "Trip"], ["masters", "Maroon Masters"], ["tourney", "Tourney"], ["league", "League"]];

const mastersView: StartRoundView = {
  tripName: "The Maroon Masters", round: 2, course: "Caledonia Golf & Fish Club", groupId: "sample-group", groupLabel: "Group 1",
  teeClock: "8:30", teeAt: "2027-04-10T08:30", format: "Fourball", scoring: "Both", startHole: 1, alsoOn: [],
  match: { opponents: "Cam Latto & Will Hayes", team: "Maroon" },
  players: [
    { name: "You", initials: "CB", me: true, profileId: "cade" },
    { name: "Jack Morgan", initials: "JM", me: false, profileId: "jack" },
    { name: "Cam Latto", initials: "CL", me: false, profileId: "cam" },
    { name: "Will Hayes", initials: "WH", me: false, profileId: "will" },
  ], attestee: "Cam Latto", attester: "Cam Latto", ready: true, started: null, turnedOn: true, pressed: { count: 0, of: 4 },
};

function mastersGolf(round: "stroke" | "1v1" | "2v2"): GolfBox {
  return { state: "today", round: 2, course: mastersView.course, date: "2027-04-10", teeTime: "08:30", phase: "before", sections: [
    ...(round === "stroke" ? [] : [{ kind: "match" as const, round: "Round 2/4", number: 1, matchIndex: 0, format: round === "1v1" ? "Singles" : "Fourball",
      view: { status: { kind: "tee" as const, time: "08:30" }, leader: null, left: { names: round === "1v1" ? ["Cade Barone"] : ["Cade Barone", "Jack Morgan"], score: "" },
        right: { names: round === "1v1" ? ["Cam Latto"] : ["Cam Latto", "Will Hayes"], score: "" }, winPct: null, stats: null } }]),
    { kind: "indi", round: "Round 2/4", format: "Stroke Play" },
  ] };
}

export default function StartRoundSample() {
  const [kind, setKind] = useState<SampleKind>("play");
  const [round, setRound] = useState<"stroke" | "1v1" | "2v2">("stroke");
  const [attesting, setAttesting] = useState(true);
  const [scoring, setScoring] = useState<"everyone" | "keeper" | "keeperOther">("everyone");
  return (
    <SimulatorShell ownsSafeArea title="Start Round page" controls={(
      <>
        <SimRow label="Event" items={KINDS} value={kind} onChange={setKind} />
        <SimRow label="Round" items={[["stroke", "Stroke"], ["1v1", "1 v 1"], ["2v2", "2 v 2"]]} value={round} onChange={setRound} />
        <SimRow label="Attesting" items={[[true, "On"], [false, "Off"]]} value={attesting} onChange={setAttesting} />
        {kind === "play" && !attesting ? (
          <SimRow label="Scoring" items={[["everyone", "Individual"], ["keeper", "I keep score"], ["keeperOther", "Friend keeps"]]} value={scoring} onChange={setScoring} />
        ) : null}
      </>
    )}>
      {kind === "masters" ? <TripModContext.Provider value>
        <TripStartRound simulator view={{ ...mastersView, attestee: attesting ? mastersView.attestee : null, attester: attesting ? mastersView.attester : null }}
          tripId="sample-masters" viewerName="Cade Barone" destination="Myrtle Beach, SC" startDate="2027-04-09" endDate="2027-04-12" roundCount={4}
          golf={mastersGolf(round)} onClose={() => router.back()} onRefresh={() => {}} onOpenScorecard={() => Alert.alert("Round started", "The scorecard opens here when playing a trip.")} />
      </TripModContext.Provider> : <StartRoundPage data={sampleStartRoundData(kind, round, attesting, scoring)} onStart={() => Alert.alert("Start Round", "Sample only: this would start the round.")} />}
    </SimulatorShell>
  );
}
