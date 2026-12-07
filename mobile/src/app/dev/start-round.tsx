import { useState } from "react";
import { Alert } from "react-native";
import { StartRoundPage, type StartRoundKind } from "~/components/round/StartRoundPage.tsx";
import { SimRow, SimulatorShell } from "~/components/dev/SimulatorShell.tsx";
import { sampleStartRoundData } from "~/lib/startRoundData.ts";

/**
 * Dev only (Building blocks → Simulators → Start Round page, project_specs.md "Start Round page", owner 2026-12-07): the
 * REAL Start Round page on made-up events, so every version can be seen: Play / Trip / Tourney / League × stroke or
 * match play × attesting on (shows who you're marking) or off. Start Round does nothing here.
 */
const KINDS: [StartRoundKind, string][] = [["play", "Play"], ["trip", "Trip"], ["tourney", "Tourney"], ["league", "League"]];

export default function StartRoundSample() {
  const [kind, setKind] = useState<StartRoundKind>("play");
  const [match, setMatch] = useState(false);
  const [attesting, setAttesting] = useState(true);
  return (
    <SimulatorShell ownsSafeArea title="Start Round page" controls={(
      <>
        <SimRow label="Event" items={KINDS} value={kind} onChange={setKind} />
        <SimRow label="Round" items={[[false, "Stroke"], [true, "Match"]]} value={match} onChange={setMatch} />
        <SimRow label="Attesting" items={[[true, "On"], [false, "Off"]]} value={attesting} onChange={setAttesting} />
      </>
    )}>
      <StartRoundPage data={sampleStartRoundData(kind, match, attesting)} onStart={() => Alert.alert("Start Round", "Sample only: this would start the round.")} />
    </SimulatorShell>
  );
}
