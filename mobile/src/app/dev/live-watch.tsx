import { useMemo, useState } from "react";
import { StyleSheet } from "react-native";
import Slider from "@react-native-community/slider";
import { clockLabel, FIRST_MINUTE, LAST_MINUTE, PAST_TIMES, pastDayCount, pastLiveTrip, pastYears } from "@/lib/dev/pastLiveTrip";
import { SimRow, SimulatorShell } from "~/components/dev/SimulatorShell.tsx";
import { WatchScreen } from "~/components/live/WatchScreen.tsx";
import { Text } from "~/components/Text.tsx";
import { colors, fonts } from "~/lib/theme.ts";

/**
 * Dev only (Building blocks → Balata Live watch screen): the real watch screen playing back a real past trip at any day and
 * time (project_specs.md "Balata Live simulator with real past trips"). Nothing is loaded or saved.
 */
export default function LiveWatchSimulator() {
  const [year, setYear] = useState(pastYears[0]);
  const [day, setDay] = useState(1);
  const [minute, setMinute] = useState(610);
  const days = pastDayCount(year);
  const { view, note } = useMemo(() => pastLiveTrip({ year, day, minute }, new Date().toLocaleDateString("en-CA")), [year, day, minute]);
  const pickYear = (next: number) => { setYear(next); setDay((d) => Math.min(d, pastDayCount(next))); };
  return <SimulatorShell title="Balata Live · past trips" ownsSafeArea background={colors.darkBackground} controls={<>
    <SimRow label="Trip" items={pastYears.map((y) => [y, String(y)] as [number, string])} value={year} onChange={pickYear} />
    <SimRow label="Day" items={[[0, "Before the trip"], ...Array.from({ length: days }, (_, i) => [i + 1, `Day ${i + 1}`] as [number, string])]} value={day} onChange={setDay} />
    <SimRow label="Time" items={PAST_TIMES.map(([label, at]) => [at, label] as [number, string])} value={minute} onChange={setMinute} />
    <Text style={styles.clock}>{clockLabel(minute)}</Text>
    <Slider accessibilityLabel="Time of day" minimumValue={FIRST_MINUTE} maximumValue={LAST_MINUTE} step={15} value={minute} onSlidingComplete={setMinute}
      minimumTrackTintColor={colors.avatarGold} maximumTrackTintColor={colors.wizardLine} thumbTintColor={colors.cream} />
    <Text style={styles.note}>{note ?? "Real players and scores. The times are estimated."}</Text>
  </>}>
    <WatchScreen code="WPASTT" sample={view} />
  </SimulatorShell>;
}

const styles = StyleSheet.create({
  clock: { fontFamily: fonts.bold, fontSize: 18, color: colors.cream, textAlign: "center" },
  note: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: colors.cream },
});
