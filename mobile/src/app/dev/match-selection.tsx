import { useEffect, useMemo, useState } from "react";
import { Alert } from "react-native";
import { router } from "expo-router";
import { SAMPLE_TRIP_ID } from "@/lib/dev/sampleTripPage";
import { SimButton, SimRow, SimulatorShell } from "~/components/dev/SimulatorShell.tsx";
import { TripSelectionRoom } from "~/components/trips/TripSelectionRoom.tsx";
import { setMockTripViewer, startMockTrip, stopMockTrip } from "~/lib/mockTripServer.ts";
import { sampleMatchSelection, type SimulatorFormat, type SimulatorMethod } from "~/lib/sampleMatchSelection.ts";

export default function MatchSelectionSimulator() {
  const [players, setPlayers] = useState(12);
  const [format, setFormat] = useState<SimulatorFormat>("Singles");
  const [method, setMethod] = useState<SimulatorMethod>("Response");
  const [reset, setReset] = useState(0);
  const [grouped, setGrouped] = useState(false);
  const [viewerIndex, setViewerIndex] = useState(0);
  const [mock, setMock] = useState(false);
  const sample = useMemo(() => {
    const fixture = sampleMatchSelection(players, format, method, new Date().toLocaleDateString("en-CA"), new Date().toISOString(), grouped);
    startMockTrip(fixture.page);
    setMockTripViewer(viewerIndex);
    return fixture;
  }, [players, format, method, reset, grouped]);
  useEffect(() => () => stopMockTrip(), []);
  return <SimulatorShell title="Match Selection simulator" ownsSafeArea controls={<>
    <SimRow label="Players" items={[4, 8, 12, 16].map(n => [n, String(n)])} value={players} onChange={setPlayers} />
    <SimRow label="Format" items={[["Singles", "Singles"], ["Fourball", "Fourball"], ["Alternate Shot", "Alternate Shot"]]} value={format} onChange={setFormat} />
    <SimRow label="Method" items={[["Response", "Response"], ["Ranks", "Ranks"], ["Randomized", "Randomized"], ["Manual", "Manual (one box)"]]} value={method} onChange={setMethod} />
    <SimRow label="Mode" items={[[false, "Real"], [true, "Mock Selection"]]} value={mock} onChange={setMock} />
    <SimRow label="Rounds" items={[[false, "One selection per round"], [true, "All rounds in one box"]]} value={grouped} onChange={setGrouped} />
    <SimRow label="View as" items={[[0, "Organizer / Maroon captain"], [1, "White captain"], [3, "Player"]]} value={viewerIndex} onChange={index => { setMockTripViewer(index); setViewerIndex(index); }} />
    <SimButton label="Reset selections" onPress={() => setReset(n => n + 1)} />
  </>}>
    <TripSelectionRoom key={`${players}:${format}:${method}:${reset}:${viewerIndex}:${grouped}:${mock}`} mock={mock} embedded tripId={SAMPLE_TRIP_ID} rounds={sample.rounds} initialRound={sample.rounds[0]?.key ?? null}
      teamNames={sample.page.setupSnapshot.values.teamNames} teamColors={sample.page.setupSnapshot.values.teamColors} onClose={() => router.back()}
      onSettings={() => Alert.alert("Simulator controls", "Use SIM to change the format or selection method.")}
      onGoToMatches={() => Alert.alert("Matches selected", "The simulated matches are ready.")} />
  </SimulatorShell>;
}
