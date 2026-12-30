import { useCallback, useEffect, useState } from "react";
import { View } from "react-native";
import type { CodeTournament } from "@/lib/platform/codeTournaments";
import { SimButton, SimRow, SimulatorShell } from "~/components/dev/SimulatorShell.tsx";
import { Text } from "~/components/Text.tsx";
import { TournamentScoring } from "~/components/tourneys/TournamentScoring.tsx";
import { useAuth } from "~/lib/auth.tsx";
import { PARTNER_NOT_IN, SIM_TOURNEY_ID, mockTourney, setMockTourneyPartnerOff, startMockScoring, startMockTourney, stopMockScoring } from "~/lib/mockScoringServer.ts";
import { SAMPLE_SCORING_COURSE } from "~/lib/scoringSamples.ts";
import { colors, fonts, gutter } from "~/lib/theme.ts";

/**
 * Dev only (Building blocks → Simulators → Tourney scoring simulator, owner 2026-12-30, Part 5b): the REAL Tourney
 * scoring screen on THE round sheet, against a pretend tournament (lib/mockScoringServer.ts). Nothing reaches the server.
 *   - Mode: Attesting (I keep Cam's score; Jake keeps mine) or Individual (attesting off for the round).
 *   - Partner's copy: what Jake has written down for me. Matches / Hole 4 off (red) / Not in yet (grey).
 *   - Save: Works / Fails (the server says no) / No signal (scores stay on the phone, grey, and go through when it's back).
 */
const CAM = "sim-cam", JAKE = "sim-jake";

function pretendTournament(me: string, attesting: boolean): CodeTournament {
  const course = SAMPLE_SCORING_COURSE;
  const setup = { course: { ref: course.ref, name: course.name, place: course.place, par: course.par, strokeIndex: course.strokeIndex }, tee: null };
  return {
    id: SIM_TOURNEY_ID, code: "SIM123", name: "Simulator Classic", organizer: JAKE, organizerPlays: true, scoring: "Gross", status: "live", createdAt: new Date().toISOString(),
    rounds: [{ number: 1, setup, date: new Date().toLocaleDateString("en-CA"), attestationRequired: attesting }],
    players: [{ profileId: me, name: "You", username: null, handicap: 10 }, { profileId: CAM, name: "Cam Latto", username: null, handicap: 8 }, { profileId: JAKE, name: "Jake Hill", username: null, handicap: 5 }],
    // Cam's own card is already in (a bogey on every third hole), so the row I keep has something to match.
    holes: course.par.map((par, i) => ({ profileId: CAM, round: 1, hole: i + 1, strokes: par + (i % 3 === 1 ? 1 : 0) })),
    cards: [], attests: [],
  } as unknown as CodeTournament;
}

export default function TourneyRoundSimulator() {
  const me = useAuth().session?.user.id ?? null;
  const [attesting, setAttesting] = useState(true);
  const [partnerCopy, setPartnerCopy] = useState<number>(0);
  const [save, setSave] = useState<"works" | "fails" | "offline">("works");
  const [seed, setSeed] = useState(1);
  const [tournament, setTournament] = useState<CodeTournament | null>(null);
  useEffect(() => { startMockScoring({ saveFails: save === "fails", noSignal: save === "offline" }); }, [save]);
  useEffect(() => () => stopMockScoring(), []);
  // A new pretend tournament for each Mode / New round.
  useEffect(() => {
    if (!me) return;
    startMockScoring({ saveFails: save === "fails", noSignal: save === "offline" });
    startMockTourney(pretendTournament(me, attesting), me, partnerCopy === 0 ? null : partnerCopy);
    setTournament(mockTourney());
    // eslint-disable-next-line react-hooks/exhaustive-deps -- partnerCopy and save change the running tournament below, they don't restart it
  }, [me, attesting, seed]);
  useEffect(() => { setMockTourneyPartnerOff(partnerCopy === 0 ? null : partnerCopy); setTournament((now) => (now ? mockTourney() : now)); }, [partnerCopy]);
  const reload = useCallback(async () => { const next = mockTourney(); if (next) setTournament(next); return !!next; }, []);
  return (
    <SimulatorShell ownsSafeArea title="Tourney scoring simulator" controls={(
      <>
        <SimRow label="Mode" items={[[true, "Attesting"], [false, "Individual"]]} value={attesting} onChange={setAttesting} />
        <SimRow label="Partner's copy" items={[[0, "Matches"], [4, "Hole 4 off"], [PARTNER_NOT_IN, "Not in yet"]]} value={partnerCopy} onChange={setPartnerCopy} />
        <SimRow label="Save" items={[["works", "Works"], ["fails", "Fails"], ["offline", "No signal"]]} value={save} onChange={setSave} />
        <SimButton label="New round" onPress={() => setSeed((n) => n + 1)} />
      </>
    )}>
      <View style={{ flex: 1, backgroundColor: colors.darkBackground, paddingHorizontal: gutter, paddingTop: 24 }}>
        <Text style={{ fontFamily: fonts.bold, fontSize: 22, color: colors.cream }}>Simulator Classic</Text>
        {!me ? <Text style={{ fontFamily: fonts.regular, fontSize: 15, color: colors.cream, marginTop: 12 }}>Sign in to use this simulator.</Text>
          : tournament ? <TournamentScoring key={`${attesting}:${seed}`} tournament={tournament} reload={reload} /> : null}
      </View>
    </SimulatorShell>
  );
}
