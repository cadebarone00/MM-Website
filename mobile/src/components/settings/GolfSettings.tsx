import { View, StyleSheet } from "react-native";
import { STAT_TYPES } from "@/lib/platform/personalRound";
import { ALLOWANCES, DISTANCE_UNITS, golfPresetsFrom, SCORE_ENTRIES, TEE_CHOICES, type GolfPresets, type PreferenceChange, type Preferences } from "@/lib/profile/preferences";
import { PillToggle } from "~/components/PillToggle.tsx";
import { SelectField } from "~/components/SelectField.tsx";
import { GamePicker } from "~/components/setup/GamePicker.tsx";
import { SettingsError, SettingsNote, SettingsSection } from "./SettingsParts.tsx";

const NO_TEES = "none";
const HOLES = [{ value: "18", label: "18 holes" }, { value: "front", label: "Front 9" }, { value: "back", label: "Back 9" }] as const;

/**
 * ☰ menu → Golf Settings (project_specs.md "Round setup as one settings page + Golf Settings presets"): my usual round
 * choices. Every new round opens filled in with them (you can still change anything on the round). Each change saves
 * straight away through the same Settings save (PUT /api/account/preferences { golf }).
 */
export function GolfSettings({ prefs, error, change }: { prefs: Preferences | null; error: string | null; change: (next: PreferenceChange) => void }) {
  if (!prefs) return <SettingsSection title="Golf Settings"><SettingsNote>Golf Settings are coming soon.</SettingsNote></SettingsSection>;
  // An older server sends no golf presets yet: read them safely (missing = the defaults).
  const golf = golfPresetsFrom(prefs.golf);
  const setGolf = (part: Partial<GolfPresets>) => change({ golf: { ...golf, ...part } });
  return (
    <>
      <SettingsNote>Every new round starts with these. You can still change any of them when you set up a round.</SettingsNote>
      {error && <SettingsError>{error}</SettingsError>}

      <SettingsSection title="Your usual round">
        <SelectField tone="dark" row label="Usual tees" value={prefs.usualTees || NO_TEES} placeholder="Not set"
          options={[{ value: NO_TEES, label: "Not set" }, ...TEE_CHOICES.map((t) => ({ value: t, label: t }))]}
          onChange={(t) => change({ usualTees: t === NO_TEES ? "" : t as (typeof TEE_CHOICES)[number] })} />
        <SelectField tone="dark" row label="Holes" value={golf.holes} options={HOLES.map((h) => ({ ...h }))} onChange={(holes) => setGolf({ holes })} />
        {golf.holes === "18" && (
          <SelectField tone="dark" row label="Starting hole" value={String(golf.startHole) as "1" | "10"}
            options={[{ value: "1", label: "Hole 1" }, { value: "10", label: "Hole 10" }]} onChange={(v) => setGolf({ startHole: v === "10" ? 10 : 1 })} />
        )}
      </SettingsSection>

      <SettingsSection title="Competition">
        <View style={styles.group}>
          <GamePicker gameId={golf.gameId} onPick={(gameId) => setGolf({ gameId })} />
          <PillToggle tone="dark" label="Use handicaps (net)" value={golf.net} onChange={(net) => setGolf({ net })} />
          {golf.net && (
            <SelectField tone="dark" row label="Handicap allowance" value={String(golf.allowance) as "100" | "90" | "80"}
              options={ALLOWANCES.map((a) => ({ value: String(a) as "100" | "90" | "80", label: `${a}%` }))} onChange={(v) => setGolf({ allowance: Number(v) as GolfPresets["allowance"] })} />
          )}
          <PillToggle tone="dark" label="Greenies" note="On every par 3" value={golf.greenies} onChange={(greenies) => setGolf({ greenies })} />
          <PillToggle tone="dark" label="Longest drive" value={golf.longest} onChange={(longest) => setGolf({ longest })} />
          <PillToggle tone="dark" label="Closest to the pin" value={golf.closest} onChange={(closest) => setGolf({ closest })} />
          <PillToggle tone="dark" label="Count toward handicap" value={golf.countForHandicap} onChange={(countForHandicap) => setGolf({ countForHandicap })} />
          {/* Owner 2026-12-07: my default for live rounds; Start Round preloads it and I can change it per round. Who can join in is in Edit profile. */}
          <PillToggle tone="dark" label="Comments & reactions" note="On your live rounds. Who can join in is set in Edit profile." value={golf.engagement} onChange={(engagement) => setGolf({ engagement })} />
        </View>
      </SettingsSection>

      <SettingsSection title="Stats">
        <View style={styles.group}>
          {STAT_TYPES.map(({ id, label }) => (
            <PillToggle key={id} tone="dark" label={label} value={golf.stats[id]} onChange={(on) => setGolf({ stats: { ...golf.stats, [id]: on } })} />
          ))}
        </View>
      </SettingsSection>

      <SettingsSection title="Scoring">
        <SelectField tone="dark" row label="Distance" value={prefs.distance} options={DISTANCE_UNITS.map((d) => ({ value: d.id, label: d.label }))}
          onChange={(distance) => change({ distance })} />
        <SelectField tone="dark" row label="Score entry" value={prefs.scoreEntry} options={SCORE_ENTRIES.map((s) => ({ value: s.id, label: s.label, detail: s.hint }))}
          onChange={(scoreEntry) => change({ scoreEntry })} />
      </SettingsSection>
    </>
  );
}

const styles = StyleSheet.create({
  group: { gap: 10 },
});
