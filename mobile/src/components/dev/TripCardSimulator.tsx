import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { TripCard } from "~/components/trips/TripCard.tsx";
import { COMPETITIONS, MATCH_SIDES, MATCH_STATES, PHASES, sampleTripCard, TEAM_FORMATS, type TripCardMix } from "~/components/trips/tripCardSamples.ts";
import { colors, fonts, gutter, radius } from "~/lib/theme.ts";

/**
 * Building blocks → Trip cards (My Trips): one card, switched through every setup it can have (project_specs.md
 * "My Trips cards show what's really happening on each trip"): competition, team format, Predict, trip state, and
 * whether the teams / matches / scores are set yet.
 */
export function TripCardSimulator() {
  const [mix, setMix] = useState<TripCardMix>({ competition: "team", teamFormat: "2 Teams", predict: true, phase: "live", ready: true });
  const set = (change: Partial<TripCardMix>) => setMix((m) => ({ ...m, ...change }));
  const { trip, info } = sampleTripCard(mix);
  const team = mix.competition === "team" || mix.competition === "both";
  return (
    <View style={styles.wrap}>
      <Chips label="Competition" items={COMPETITIONS} value={mix.competition} onChange={(competition) => set({ competition })} />
      {team && <Chips label="Team format" items={TEAM_FORMATS.map((f) => [f, f] as [typeof f, string])} value={mix.teamFormat} onChange={(teamFormat) => set({ teamFormat })} />}
      <Chips label="Predict" items={[[true, "On"], [false, "Off"]]} value={mix.predict} onChange={(predict) => set({ predict })} />
      <Chips label="Trip" items={PHASES} value={mix.phase} onChange={(phase) => set({ phase })} />
      <Chips label="Teams / matches / scores" items={[[true, "Set"], [false, "Not set yet"]]} value={mix.ready} onChange={(ready) => set({ ready })} />
      {/* My match on a 2 Teams card (owner 2026-12-24). "Tee time" and "Live score" show what the card will look like once the server sends them. */}
      {team && mix.teamFormat === "2 Teams" && mix.ready && mix.phase !== "past" && <>
        <Chips label="My match" items={MATCH_SIDES} value={mix.matchSides ?? "pair"} onChange={(matchSides) => set({ matchSides })} />
        <Chips label="Match shows" items={MATCH_STATES} value={mix.matchState ?? "vs"} onChange={(matchState) => set({ matchState })} />
      </>}
      <View style={styles.page}>
        <TripCard trip={trip} phase={mix.phase} info={info} onPress={() => {}} />
      </View>
    </View>
  );
}

function Chips<T extends string | boolean>({ label, items, value, onChange }: { label: string; items: [T, string][]; value: T; onChange: (v: T) => void }) {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.chips}>
        {items.map(([v, text]) => <Pressable key={String(v)} accessibilityRole="button" accessibilityState={{ selected: v === value }} onPress={() => onChange(v)}
          style={[styles.chip, v === value && styles.chipOn]}><Text style={[styles.chipText, v === value && styles.chipTextOn]}>{text}</Text></Pressable>)}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 10 },
  row: { gap: 6 },
  label: { fontFamily: fonts.semibold, fontSize: 13, color: colors.ink },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chip: { minHeight: 34, paddingHorizontal: 12, alignItems: "center", justifyContent: "center", borderRadius: radius.pill, borderWidth: 1, borderColor: colors.line },
  chipOn: { backgroundColor: colors.page, borderColor: colors.page },
  chipText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.ink },
  chipTextOn: { color: colors.cream },
  page: { backgroundColor: colors.darkBackground, borderRadius: radius.card, paddingHorizontal: gutter, paddingVertical: 6 },
});
