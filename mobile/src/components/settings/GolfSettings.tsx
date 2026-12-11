import { View, StyleSheet } from "react-native";
import { STAT_TYPES } from "@/lib/platform/personalRound";
import { DISTANCE_UNITS, golfPresetsFrom, type GolfPresets, type PreferenceChange, type Preferences } from "@/lib/profile/preferences";
import { FormatSlider } from "~/components/trips/FormatSlider.tsx";
import { SettingsError, SettingsNote, SettingsSection, SettingsToggle } from "./SettingsParts.tsx";

/**
 * ☰ menu → Golf Settings (owner 2026-12-10): only Comments & reactions, Stats (one switch for all + each stat) and Distance.
 * Every round starts on 18 holes from hole 1, each player picks a tee, and every round counts toward handicap (team formats
 * never do), so those aren't settings. Public / private rounds follow the profile switch in Edit profile.
 * Each change saves straight away through the same Settings save (PUT /api/account/preferences { golf } / { distance }).
 */
export function GolfSettings({ prefs, error, change }: { prefs: Preferences | null; error: string | null; change: (next: PreferenceChange) => void }) {
  if (!prefs) return <SettingsSection title="Golf Settings"><SettingsNote>Golf Settings are coming soon.</SettingsNote></SettingsSection>;
  // An older server sends no golf presets yet: read them safely (missing = the defaults).
  const golf = golfPresetsFrom(prefs.golf);
  const setGolf = (part: Partial<GolfPresets>) => change({ golf: { ...golf, ...part } });
  const allStats = STAT_TYPES.every(({ id }) => golf.stats[id]);
  const setAllStats = (on: boolean) => setGolf({ stats: Object.fromEntries(STAT_TYPES.map(({ id }) => [id, on])) as GolfPresets["stats"] });
  return (
    <>
      <SettingsNote>Every new round starts with these. You can still change them when you set up a round.</SettingsNote>
      {error && <SettingsError>{error}</SettingsError>}

      <SettingsSection title="Live rounds">
        {/* Owner 2026-12-07: my default for live rounds; Start Round preloads it and I can change it per round. Who can join in is in Edit profile. */}
        <SettingsToggle label="Comments & reactions" note="On your live rounds. Who can join in is set in Edit profile." value={golf.engagement} onChange={(engagement) => setGolf({ engagement })} />
      </SettingsSection>

      <SettingsSection title="Stats">
        <View style={styles.group}>
          <SettingsToggle label="Stats" note="Turns every stat on or off" value={allStats} onChange={setAllStats} />
          {STAT_TYPES.map(({ id, label }) => (
            <SettingsToggle key={id} label={label} value={golf.stats[id]} onChange={(on) => setGolf({ stats: { ...golf.stats, [id]: on } })} />
          ))}
        </View>
      </SettingsSection>

      <SettingsSection title="Distance">
        {/* The trip's slider look (owner 2026-12-10). */}
        <FormatSlider compact label="Distance" options={DISTANCE_UNITS.map((d) => d.label)} value={DISTANCE_UNITS.find((d) => d.id === prefs.distance)?.label ?? "Yards"} disabled={false}
          onChange={(label) => { const unit = DISTANCE_UNITS.find((d) => d.label === label); if (unit) change({ distance: unit.id }); }} />
      </SettingsSection>
    </>
  );
}

const styles = StyleSheet.create({
  group: { gap: 2 },
});
