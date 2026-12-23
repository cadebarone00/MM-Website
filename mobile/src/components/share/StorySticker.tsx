import { StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { BalataLogo } from "~/components/BalataLogo.tsx";
import { fonts } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";
import type { StickerData } from "~/lib/storySticker.ts";

/**
 * The Story sticker (spec "Integrations pack", Part 1) for a finished match or the final standings: a dark rounded card
 * the player drops over their own photo in Instagram. Outside the rounded corners the picture is see-through. A strip on top in the team colors, then the result, then "scored on the Balata app". Trip colors follow the trip (Maroon Masters = its own).
 */
export const STICKER_WIDTH = 300;
const white = (alpha: number) => `rgba(255,255,255,${alpha})`;

/** Matches and standings (a round is the full-story RoundShareCard). */
export type StickerOnly = Exclude<StickerData, { kind: "round" }>;

export function StorySticker({ data }: { data: StickerOnly }) {
  const colors = useTripColors();
  const stripe = [data.teams[0].color, data.teams[1].color];
  return (
    <View style={[styles.card, { backgroundColor: colors.page, borderColor: colors.tripBorder }]} collapsable={false}>
      <View style={styles.stripe}>
        <View style={[styles.stripeHalf, { backgroundColor: stripe[0] }]} />
        <View style={[styles.stripeHalf, { backgroundColor: stripe[1] }]} />
      </View>
      <View style={styles.body}>
        {data.kind === "match" && <MatchBody data={data} gold={colors.avatarGold} />}
        {data.kind === "standings" && <StandingsBody data={data} gold={colors.avatarGold} />}
        <View style={styles.footer}>
          <Text style={styles.footerWords}>scored on the</Text>
          <BalataLogo light style={styles.footerLogo} />
          <Text style={styles.footerWords}>app</Text>
        </View>
      </View>
    </View>
  );
}

function MatchBody({ data, gold }: { data: Extract<StickerData, { kind: "match" }>; gold: string }) {
  const side = (i: 0 | 1) => <View style={[styles.side, i === 1 && styles.sideRight]}>
    <Text style={[styles.caps, { color: data.teams[i].color }, i === 1 && styles.right]} numberOfLines={1}>{data.teams[i].name.toUpperCase()}</Text>
    {data.players[i].map((name) => <Text key={name} style={[styles.player, data.winner === i && styles.playerWon, i === 1 && styles.right]} numberOfLines={1}>{name}</Text>)}
  </View>;
  const verdict = data.winner === null ? "Halved" : `${data.teams[data.winner].name} wins`;
  return <>
    <Text style={[styles.eyebrow, { color: gold }]} numberOfLines={1}>{data.eyebrow.toUpperCase()}</Text>
    {!!data.course && <Text style={styles.date} numberOfLines={1}>{data.course}</Text>}
    <View style={styles.matchRow}>
      {side(0)}
      <Text style={[styles.result, { color: gold }]}>{data.result}</Text>
      {side(1)}
    </View>
    <Text style={[styles.verdict, { color: data.winner === null ? white(0.8) : data.teams[data.winner].color }]} numberOfLines={1}>{verdict}</Text>
  </>;
}

function StandingsBody({ data, gold }: { data: Extract<StickerData, { kind: "standings" }>; gold: string }) {
  const side = (i: 0 | 1) => <View style={[styles.side, i === 1 && styles.sideRight]}>
    <Text style={[styles.teamName, { color: data.teams[i].color }, i === 1 && styles.right]} numberOfLines={2}>{data.teams[i].name}</Text>
    <Text style={[styles.teamScore, data.winner !== null && data.winner !== i && styles.teamScoreLost, i === 1 && styles.right]}>{data.scores[i]}</Text>
  </View>;
  const verdict = data.winner === null ? "Tied" : `${data.teams[data.winner].name} wins`;
  return <>
    <Text style={[styles.eyebrow, { color: gold }]} numberOfLines={1}>{data.eyebrow.toUpperCase()}</Text>
    <Text style={[styles.caps, { color: white(0.6) }]}>FINAL</Text>
    <View style={styles.matchRow}>{side(0)}{side(1)}</View>
    <Text style={[styles.verdict, { color: data.winner === null ? white(0.8) : data.teams[data.winner].color }]} numberOfLines={1}>{verdict}</Text>
  </>;
}

const styles = StyleSheet.create({
  card: { width: STICKER_WIDTH, borderRadius: 22, borderWidth: 1, overflow: "hidden" },
  stripe: { flexDirection: "row", height: 6 },
  stripeHalf: { flex: 1 },
  body: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 12, alignItems: "center" },
  eyebrow: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 1.6, textAlign: "center" },
  caps: { fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 1.2, marginTop: 2 },
  date: { fontFamily: fonts.regular, fontSize: 14, color: white(0.72), textAlign: "center", marginTop: 2 },
  matchRow: { flexDirection: "row", alignItems: "center", alignSelf: "stretch", marginTop: 14, gap: 10 },
  side: { flex: 1, minWidth: 0 },
  sideRight: { alignItems: "flex-end" },
  right: { textAlign: "right" },
  player: { fontFamily: fonts.semibold, fontSize: 17, color: white(0.75), marginTop: 2 },
  playerWon: { color: "#ffffff" },
  result: { fontFamily: fonts.bold, fontSize: 30 },
  teamName: { fontFamily: fonts.bold, fontSize: 16 },
  teamScore: { fontFamily: fonts.bold, fontSize: 44, lineHeight: 52, color: "#ffffff" },
  teamScoreLost: { color: white(0.6) },
  verdict: { fontFamily: fonts.semibold, fontSize: 15, marginTop: 10 },
  footer: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 2, marginTop: 14 },
  footerWords: { color: white(0.75), fontFamily: fonts.regular, fontSize: 11 },
  footerLogo: { width: 60, height: 20, marginHorizontal: -6, opacity: 0.85 },
});
