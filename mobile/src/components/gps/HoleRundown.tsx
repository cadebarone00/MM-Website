import { useState, type ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import type { HoleCard } from "@/lib/platform/golfGps/shots/card";
import type { ShotResult } from "@/lib/platform/playerRounds";
import { stepStrokes } from "@/lib/platform/roundScoring";
import { colors, fonts, minTap, radius } from "~/lib/theme.ts";

/** Row height: six rows and the buttons fit the hole screen's fixed panel. */
export const RUNDOWN_ROW = 40;

const FAIRWAY: { value: ShotResult; symbol: string; name: string }[] = [
  { value: "center", symbol: "✓", name: "hit" }, { value: "left", symbol: "←", name: "missed left" }, { value: "right", symbol: "→", name: "missed right" },
];
const GREEN: { value: ShotResult; symbol: string; name: string }[] = [
  ...FAIRWAY, { value: "up", symbol: "↑", name: "missed long" }, { value: "down", symbol: "↓", name: "missed short" },
];

/**
 * The hole rundown (spec 5.6): a short confirmation before Submit Hole, not a shot list. Each value starts from the
 * dots and can be corrected. `needsScore`: a Picked up / Conceded hole with no score typed yet (Submit Hole waits for it).
 * Remount it (key) for a new hole or a new ending, so it starts from that hole's card.
 */
export function HoleRundown({ par, card, needsScore, puttFeet, shots, onShots, partnerName, partnerStrokes, onKeepEditing, onSubmit }: {
  par: number; card: HoleCard; needsScore: boolean;
  /** Each putt's length, shown while the number of putts still matches. */ puttFeet: number[];
  /** Full shots on the hole, and the page with their club, height and curve (null = none). */ shots: number; onShots: (() => void) | null;
  /** First name of the partner I attest for; no name = no partner row. */
  partnerName?: string; partnerStrokes?: number | null;
  onKeepEditing(): void;
  onSubmit(card: HoleCard, partnerStrokes: number | null): void;
}) {
  const [fairway, setFairway] = useState(card.fairway);
  const [green, setGreen] = useState(card.green);
  const [putts, setPutts] = useState(card.putts);
  const [strokes, setStrokes] = useState<number | null>(needsScore ? null : card.strokes);
  const [partner, setPartner] = useState<number | null>(partnerStrokes ?? null);
  const ready = strokes !== null;

  return (
    <View style={styles.wrap}>
      <View style={styles.rows}>
        {par >= 4 && <Row label="Fairway hit"><Choices label="Fairway" options={FAIRWAY} value={fairway} onChange={setFairway} /></Row>}
        <Row label="Green hit"><Choices label="Green" options={GREEN} value={green} onChange={setGreen} /></Row>
        <Row label={putts && putts === puttFeet.length ? `Putts (${puttFeet.join(", ")} ft)` : "Putts"}>
          <Stepper label="putts" value={putts} onStep={(d) => setPutts(Math.min(10, Math.max(0, (putts ?? 0) + d)))} />
        </Row>
        {onShots && <Row label="Height and curve">
          <Pressable accessibilityRole="button" accessibilityLabel={`Height and curve of ${shots} ${shots === 1 ? "shot" : "shots"}`} hitSlop={(minTap - 36) / 2} onPress={onShots} style={({ pressed }) => [styles.chip, styles.shots, pressed && styles.pressed]}>
            <Text style={styles.chipText}>{`${shots} ${shots === 1 ? "Shot" : "Shots"}  ›`}</Text>
          </Pressable>
        </Row>}
        <Row label="Your score">
          <Stepper label="your score" value={strokes} onStep={(d) => setStrokes(stepStrokes(strokes, par, d))} />
        </Row>
        {partnerName ? (
          <Row label={`${partnerName}'s score`}>
            <Stepper label={`${partnerName}'s score`} value={partner} onStep={(d) => setPartner(stepStrokes(partner, par, d))} />
          </Row>
        ) : null}
      </View>
      <View style={styles.actions}>
        <Pressable accessibilityRole="button" onPress={onKeepEditing} style={({ pressed }) => [styles.button, styles.secondary, pressed && styles.pressed]}>
          <Text style={styles.secondaryText}>Keep Editing</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityState={{ disabled: !ready }} disabled={!ready}
          onPress={() => { if (strokes !== null) onSubmit({ ...card, fairway: par >= 4 ? fairway : null, green, putts, strokes }, partner); }}
          style={({ pressed }) => [styles.button, styles.primary, !ready && styles.disabled, pressed && styles.pressed]}>
          <Text style={styles.primaryText}>Submit Hole</Text>
        </Pressable>
      </View>
    </View>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={styles.row}>
      <Text style={styles.label} numberOfLines={1}>{label}</Text>
      {children}
    </View>
  );
}

function Choices({ label, options, value, onChange }: { label: string; options: typeof GREEN; value: ShotResult | null; onChange(next: ShotResult | null): void }) {
  return (
    <View style={styles.choices}>
      {options.map((o) => {
        const on = value === o.value;
        return (
          <Pressable key={o.value} accessibilityRole="button" accessibilityLabel={`${label} ${o.name}`} accessibilityState={{ selected: on }}
            hitSlop={(minTap - 36) / 2} onPress={() => onChange(on ? null : o.value)} style={[styles.chip, on && (o.value === "center" ? styles.chipHit : styles.chipMiss)]}>
            <Text style={[styles.chipText, on && o.value === "center" && styles.chipTextHit]}>{o.symbol}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function Stepper({ label, value, onStep }: { label: string; value: number | null; onStep(delta: 1 | -1): void }) {
  return (
    <View style={styles.choices}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Less ${label}`} hitSlop={(minTap - 36) / 2} onPress={() => onStep(-1)} style={styles.chip}>
        <Text style={styles.chipText}>{"−"}</Text>
      </Pressable>
      <Text style={styles.value} accessibilityLabel={`${label} ${value ?? "not set"}`}>{value ?? "-"}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={`More ${label}`} hitSlop={(minTap - 36) / 2} onPress={() => onStep(1)} style={styles.chip}>
        <Text style={styles.chipText}>+</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, justifyContent: "space-between" },
  rows: { gap: 2 },
  row: { height: RUNDOWN_ROW, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  label: { flex: 1, minWidth: 0, fontFamily: fonts.semibold, fontSize: 17, color: colors.cream },
  choices: { flexDirection: "row", alignItems: "center", gap: 6 },
  chip: { width: 36, height: 36, borderRadius: radius.close, alignItems: "center", justifyContent: "center", backgroundColor: colors.fairway500 },
  shots: { width: "auto", paddingHorizontal: 14 },
  chipHit: { backgroundColor: colors.gold },
  chipMiss: { backgroundColor: colors.tripPillLine },
  chipText: { fontFamily: fonts.bold, fontSize: 16, color: colors.cream },
  chipTextHit: { color: colors.ink },
  value: { minWidth: 32, textAlign: "center", fontFamily: fonts.bold, fontSize: 20, color: colors.cream, fontVariant: ["tabular-nums"] },
  actions: { flexDirection: "row", gap: 10, paddingRight: 56 },
  button: { flex: 1, height: 46, borderRadius: radius.control, alignItems: "center", justifyContent: "center" },
  primary: { backgroundColor: colors.gold },
  secondary: { borderWidth: 1, borderColor: colors.tripBorder },
  primaryText: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink },
  secondaryText: { fontFamily: fonts.bold, fontSize: 15, color: colors.cream },
  disabled: { opacity: 0.4 },
  pressed: { opacity: 0.85 },
});
