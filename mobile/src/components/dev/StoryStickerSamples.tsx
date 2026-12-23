import { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { Button } from "~/components/Button.tsx";
import { CARD_HEIGHT, CARD_WIDTH, RoundShareCard } from "~/components/share/RoundShareCard.tsx";
import { StorySticker } from "~/components/share/StorySticker.tsx";
import { useStoryShare } from "~/components/share/useStoryShare.tsx";
import { instagramStoryReady, storyShareBuilt } from "~/lib/storyShare.ts";
import type { StickerData, StickerTeam } from "~/lib/storySticker.ts";
import { SHARE_ICON } from "~/lib/shareLink.ts";
import { colors, fonts, withAlpha, radius } from "~/lib/theme.ts";

/**
 * Building blocks → Story stickers (spec "Integrations pack", Parts 1 + 1b). Every sticker and the round Scorecard card with SAMPLE data (not real people or
 * scores), and whether this build + phone can share to Instagram. Share runs the real menu.
 */
const TEAMS: [StickerTeam, StickerTeam] = [
  { name: "Sample Team A", color: "#dcc495", base: "#7a1f2b" },
  { name: "Sample Team B", color: "#e89a9a", base: "#f3ece0" },
];
// SAMPLE pars and strokes (not a real round): 18 holes, par 72.
const PARS = [4, 5, 4, 4, 3, 5, 3, 4, 4, 4, 4, 3, 4, 5, 4, 4, 3, 5];
const SAMPLE_HOLES = (strokes: number[]) => PARS.map((par, i) => ({ number: i + 1, par, strokes: strokes[i] })) as Extract<StickerData, { kind: "round" }>["holes"];
const SAMPLES: Record<"Round" | "Round + match" | "Match" | "Halved" | "Standings" | "Tied", StickerData> = {
  "Round": { kind: "round", eyebrow: null, course: "Sample Course", date: "Sat, Jan 9", format: null, total: 78, toPar: "+6", match: null, holes: SAMPLE_HOLES([4, 6, 3, 4, 3, 6, 4, 5, 6, 4, 5, 3, 4, 5, 4, 3, 4, 5]) },
  "Round + match": { kind: "round", eyebrow: "Sample Trip", course: "Sample Course", date: "Sat, Jan 9", format: "Four-Ball", total: 74, toPar: "+2", match: { label: "Won 3&2", result: "won" }, holes: SAMPLE_HOLES([4, 4, 4, 5, 3, 5, 3, 4, 5, 4, 4, 3, 5, 4, 4, 4, 4, 5]) },
  "Match": { kind: "match", eyebrow: "Match 3", course: "Sample Course", teams: TEAMS, players: [["Player 1", "Player 2"], ["Player 3", "Player 4"]], result: "4&2", winner: 0 },
  "Halved": { kind: "match", eyebrow: "Match 5", course: null, teams: TEAMS, players: [["Player 1"], ["Player 3"]], result: "AS", winner: null },
  "Standings": { kind: "standings", eyebrow: "Team competition", teams: TEAMS, scores: ["12½", "9½"], winner: 0 },
  "Tied": { kind: "standings", eyebrow: "Team competition", teams: TEAMS, scores: ["11", "11"], winner: null },
};
type SampleName = keyof typeof SAMPLES;

export function StoryStickerSamples() {
  const [pick, setPick] = useState<SampleName>("Match");
  const [instagram, setInstagram] = useState<boolean | null>(null);
  useEffect(() => { void instagramStoryReady().then(setInstagram); }, []);
  const story = useStoryShare();
  return (
    <View style={styles.wrap}>
      <View style={styles.chips}>
        {(Object.keys(SAMPLES) as SampleName[]).map((name) => <Pressable key={name} accessibilityRole="button" accessibilityState={{ selected: pick === name }}
          onPress={() => setPick(name)} style={[styles.chip, pick === name && styles.chipOn]}>
          <Text style={[styles.chipText, pick === name && styles.chipTextOn]}>{name}</Text>
        </Pressable>)}
      </View>
      <View style={styles.photo}>
        <Text style={styles.photoLabel}>{SAMPLES[pick].kind === "round" ? "(the whole story, shown at 80%)" : "(their photo goes here)"}</Text>
        {(() => { const data = SAMPLES[pick]; return data.kind === "round"
          ? <View style={styles.fullWrap}><View style={styles.fullScale}><RoundShareCard data={data} /></View></View>
          : <StorySticker data={data} />; })()}
      </View>
      <Text style={styles.status}>Instagram add-on in this build: {storyShareBuilt ? "yes" : "no (needs a new dev build)"}</Text>
      <Text style={styles.status}>Instagram on this phone: {instagram === null ? "checking…" : instagram ? "yes, Share shows the menu" : "no, Share goes straight to More…"}</Text>
      <Button label="Share this sample" icon={SHARE_ICON} disabled={story.busy} onPress={() => story.share(SAMPLES[pick])} />
      {story.element}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 10 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { minHeight: 36, justifyContent: "center", paddingHorizontal: 12, borderRadius: 18, borderWidth: 1, borderColor: colors.raised },
  chipOn: { backgroundColor: colors.raised },
  chipText: { color: colors.ink, fontFamily: fonts.semibold, fontSize: 13 },
  chipTextOn: { color: colors.white },
  photo: { alignItems: "center", justifyContent: "center", paddingVertical: 28, borderRadius: radius.card, backgroundColor: "#6b7b8c" },
  photoLabel: { position: "absolute", top: 8, color: withAlpha(colors.white, 0.7), fontFamily: fonts.regular, fontSize: 12 },
  // The full story card at 80% so it fits the page.
  fullWrap: { width: CARD_WIDTH * 0.8, height: CARD_HEIGHT * 0.8, overflow: "hidden" },
  fullScale: { width: CARD_WIDTH, height: CARD_HEIGHT, transform: [{ scale: 0.8 }], transformOrigin: "top left" },
  status: { color: colors.ink, fontFamily: fonts.regular, fontSize: 13 },
});
