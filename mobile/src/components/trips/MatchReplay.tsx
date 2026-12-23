import { StyleSheet, Pressable, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import Slider from "@react-native-community/slider";
import Svg, { Circle, Line, Path } from "react-native-svg";
import type { MatchCard } from "@/lib/platform/matchCenter";
import { replayFrame } from "@/lib/platform/matchReplay";
import { fonts } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";
import { GoldBox } from "./GoldBox.tsx";
import type { TeamPaint } from "./teamPaint.ts";

/** A single read-only cursor drives the ribbon, result strip and parent scorecard. */
export function MatchReplay({ card, names, paint, selected, onSelect }: {
  card: MatchCard; names: [string, string]; paint: [TeamPaint, TeamPaint];
  selected: number | null; onSelect: (hole: number | null) => void;
}) {
  const c = useTripColors();
  const frame = replayFrame(card, selected, names);
  const n = card.holes.length;
  const points = card.holes.slice(0, frame.hole);
  const scale = Math.max(2, ...card.holes.slice(0, frame.limit).map((h) => Math.abs(h.lead ?? 0)));
  const x = (h: number) => 12 + h / Math.max(1, n) * 296;
  const y = (lead: number) => 78 - lead / scale * 54;
  let path = `M ${x(0)} ${y(0)}`;
  for (const h of points) path += ` H ${x(h.hole)} V ${y(h.lead ?? 0)}`;
  const ink = { color: c.cream };
  const button = (label: string, action: () => void, disabled = false) => <Pressable onPress={action} disabled={disabled}
    accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }} style={[styles.button, { borderColor: c.avatarRing, opacity: disabled ? 0.35 : 1 }]}>
    <Text style={[styles.control, ink]}>{label}</Text>
  </Pressable>;
  return <GoldBox outline="none" corner={0} style={styles.box}>
    <View style={styles.heading}><Text style={[styles.eyebrow, { color: c.avatarGold }]}>MATCH REPLAY</Text><Text style={[styles.caption, ink]}>{frame.hole ? `After hole ${frame.hole}` : "First tee"}</Text></View>
    <Text style={[styles.title, ink]} accessibilityLiveRegion="polite">{frame.status}</Text>
    <View style={styles.legend}>
      {names.map((name, i) => <Text key={i} style={[styles.caption, ink, { flex: 1 }]}>{i === 0 ? "A ↑" : "B ↓"} {name}</Text>)}
    </View>
    <View accessibilityRole="image" accessibilityLabel={`Match lead through hole ${frame.hole}. ${points.map((h) => `Hole ${h.hole}: ${h.lead === 0 ? "all square" : `${names[(h.lead ?? 0) > 0 ? 0 : 1]} ${Math.abs(h.lead ?? 0)} up`}`).join(". ")}`}>
      <Svg width="100%" height={156} viewBox="0 0 320 156" accessible={false}>
        <Line x1={12} x2={308} y1={78} y2={78} stroke={c.avatarRing} strokeDasharray="4 4" />
        {points.map((h, i) => {
          const previousLead = i ? points[i - 1].lead ?? 0 : 0;
          return <Path key={h.hole} d={`M ${x(h.hole - 1)} 78 H ${x(h.hole)} V ${y(previousLead)} H ${x(h.hole - 1)} Z`}
            fill={paint[previousLead >= 0 ? 0 : 1].base} opacity={0.45} />;
        })}
        <Path d={path} fill="none" stroke={c.avatarGold} strokeWidth={2.5} />
        <Line x1={x(frame.hole)} x2={x(frame.hole)} y1={16} y2={140} stroke={c.avatarRing} />
        <Circle cx={x(frame.hole)} cy={y(frame.lead)} r={5} fill={c.cream} stroke={c.avatarGold} strokeWidth={2} />
      </Svg>
      <Text style={[styles.baseline, { color: c.cream }]}>AS</Text>
    </View>
    <View style={styles.axis}><Text style={[styles.caption, ink]}>Start</Text><Text style={[styles.caption, ink]}>Hole {n}</Text></View>
    <Slider value={frame.hole} minimumValue={0} maximumValue={Math.max(1, n)} upperLimit={Math.max(1, frame.limit)} step={1} disabled={!frame.limit}
      onValueChange={onSelect} minimumTrackTintColor={c.avatarGold} maximumTrackTintColor={c.avatarRing} thumbTintColor={c.avatarGold}
      accessibilityLabel="Replay completed holes" accessibilityValue={{ min: 0, max: frame.limit, now: frame.hole, text: `${frame.hole ? `After hole ${frame.hole}` : "Before play"}. ${frame.status}` }} />
    <View style={styles.controls}>
      {button("Previous", () => onSelect(frame.hole - 1), frame.hole === 0)}
      {button("Latest", () => onSelect(null), selected === null)}
      {button("Next", () => onSelect(frame.hole + 1), frame.hole === frame.limit)}
    </View>
    <Text style={[styles.eyebrow, { color: c.avatarGold, marginTop: 18 }]}>HOLE RESULTS</Text>
    <View style={styles.strip}>{card.holes.map((h) => {
      const known = h.hole <= frame.limit;
      const revealed = known && h.hole <= frame.hole;
      const side = h.winner === "left" ? 0 : h.winner === "right" ? 1 : null;
      const label = !revealed ? "" : side === null ? "=" : side === 0 ? "A" : "B";
      return <Pressable key={h.hole} disabled={!known} onPress={() => onSelect(h.hole)} accessibilityRole="button"
        accessibilityState={{ disabled: !known, selected: frame.hole === h.hole }} accessibilityLabel={`Hole ${h.hole}: ${!known ? "no replay result" : !revealed ? "select to reveal" : side === null ? "halved" : `${names[side]} won`}`}
        style={[styles.tile, { borderColor: h.hole === frame.hole ? c.avatarGold : c.avatarRing }]}>
        <Text style={[styles.number, ink]}>{h.hole}</Text>
        <View style={[styles.result, { backgroundColor: revealed && side !== null ? paint[side].base : c.tripFill }]}><Text style={[styles.number, { color: revealed && side !== null ? paint[side].text : c.cream }]}>{label}</Text></View>
      </Pressable>;
    })}</View>
    <Text style={[styles.caption, ink]}>= Halved · A / B identify the teams above</Text>
    {frame.point && <Text style={[styles.caption, ink]}>Hole {frame.hole} · Par {frame.point.par} · A {frame.point.left} / B {frame.point.right}</Text>}
    {frame.limit === 0 && <Text style={[styles.caption, ink]}>Replay starts when both sides have complete hole scores.</Text>}
  </GoldBox>;
}

const styles = StyleSheet.create({
  box: { padding: 16, gap: 8 }, heading: { flexDirection: "row", justifyContent: "space-between", gap: 8 },
  eyebrow: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 1.5 },
  title: { fontFamily: fonts.semibold, fontSize: 24 }, caption: { fontFamily: fonts.semibold, fontSize: 12 },
  legend: { flexDirection: "row", gap: 12 }, axis: { flexDirection: "row", justifyContent: "space-between" },
  baseline: { position: "absolute", top: 62, left: 3, fontFamily: fonts.semibold, fontSize: 11 },
  controls: { flexDirection: "row", gap: 8 }, control: { fontFamily: fonts.semibold, fontSize: 13 },
  button: { flex: 1, minHeight: 44, borderWidth: 1, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  strip: { flexDirection: "row", flexWrap: "wrap", gap: 4 },
  tile: { width: "10%", flexGrow: 1, minHeight: 48, borderWidth: 1, borderRadius: 5, alignItems: "center", paddingTop: 3 },
  number: { fontFamily: fonts.bold, fontSize: 11 }, result: { alignSelf: "stretch", alignItems: "center", justifyContent: "center", minHeight: 24, marginTop: 3 },
});
