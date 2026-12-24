import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SimButton, SimRow, SimulatorShell } from "~/components/dev/SimulatorShell.tsx";
import { dueAlerts, onPaceFor, toParText, type AlertHole, type Baseline, type RoundAlert } from "@/lib/platform/roundAlerts";
import { catalogEntry, fillBlanks, type NotificationKind } from "@/lib/notifications/catalog";
import { HIGHLIGHT_RULE, highlightWords } from "@/lib/notifications/roundAlertWords";
// The saved sheet straight from its file: lib/highlights/builtIn.ts runs it through upgrade.ts → canonical.ts, which needs
// node:crypto (website only) and broke the whole app in Expo Go. The file is already the current shape (schemaVersion 3).
import builtInFile from "@/lib/highlights/builtInConfig.json";
import type { HighlightConfig } from "@/lib/highlights/types";
const BUILT_IN_HIGHLIGHTS = builtInFile.config as unknown as HighlightConfig;
import { colors, fonts, gutter, withAlpha } from "~/lib/theme.ts";

/**
 * Round alerts simulator (Part 2, docs/superpowers/plans/2026-12-24-round-alerts.md): a made-up round played hole by
 * hole through the REAL engine (lib/platform/roundAlerts.ts). Each hole lists the alerts it sends, their wording
 * (version 1, blanks filled) and who gets them. Nothing is sent. Every state gets a sim control (owner rule).
 */
type Script = "fiftyNine" | "pr" | "rough" | "birdies" | "ace";
const SCRIPTS: [Script, string][] = [["fiftyNine", "59 Watch"], ["pr", "PR day"], ["rough", "Rough start"], ["birdies", "Birdie run"], ["ace", "Hole in one"]];
// Par 72: 4 par 3s (3, 8, 12, 16), 4 par 5s (5, 9, 13, 18).
const PARS = [4, 4, 3, 4, 5, 4, 4, 3, 5, 4, 4, 3, 5, 4, 4, 3, 4, 5];
const CARDS: Record<Script, number[]> = {
  // The owner's example shape: −5 thru 7, a par, birdies, then a late bogey ends it.
  fiftyNine: [3, 3, 2, 3, 4, 4, 4, 4, 4, 3, 3, 2, 4, 3, 3, 3, 5, 4],
  pr: [4, 3, 3, 4, 4, 4, 4, 3, 4, 4, 3, 3, 5, 4, 4, 3, 4, 5],
  rough: [6, 5, 4, 5, 7, 5, 4, 3, 5, 4, 5, 3, 5, 4, 4, 3, 4, 5],
  birdies: [4, 3, 2, 3, 5, 4, 4, 3, 5, 4, 4, 3, 5, 4, 4, 3, 4, 5],
  ace: [4, 4, 3, 4, 5, 4, 4, 1, 5, 4, 4, 3, 5, 4, 4, 3, 4, 5],
};
type Golfer = "regular" | "new";
const GOLFERS: [Golfer, string][] = [["regular", "Avg 79, best 71, 12 rounds"], ["new", "New (2 rounds)"]];
const BASELINES: Record<Golfer, Baseline> = {
  regular: { averageToPar: 7, scoringAverage: 79, best: 71, eighteens: 12 },
  new: { averageToPar: 9, scoringAverage: 81, best: 78, eighteens: 2 },
};

export default function RoundAlertsSimulator() {
  const [script, setScript] = useState<Script>("fiftyNine");
  const [golfer, setGolfer] = useState<Golfer>("regular");
  const [struggling, setStruggling] = useState(true);
  const [thru, setThru] = useState(18);

  // Play every hole up to `thru`, claiming what's due like the server does.
  const steps = useMemo(() => {
    const sent = new Set<string>();
    const strokes = CARDS[script];
    const out: { hole: number; toPar: number; pace: number | null; alerts: RoundAlert[] }[] = [];
    for (let n = 1; n <= thru; n++) {
      const holes: AlertHole[] = PARS.map((par, i) => ({ hole: i + 1, par, strokes: i < n ? strokes[i] : null }));
      const alerts = dueAlerts({ name: "Cam Latto", holes, newest: n, baseline: BASELINES[golfer], sent, strugglingOff: !struggling });
      alerts.forEach((a) => sent.add(a.event));
      out.push({ hole: n, toPar: holes.slice(0, n).reduce((t, h) => t + (h.strokes! - h.par!), 0), pace: onPaceFor(holes), alerts });
    }
    return out;
  }, [script, golfer, struggling, thru]);

  return (
    <SimulatorShell title="Round alerts simulator" controls={(
      <>
        <SimRow label="Round" items={SCRIPTS} value={script} onChange={setScript} />
        <SimRow label="Golfer" items={GOLFERS} value={golfer} onChange={setGolfer} />
        <SimRow label="Struggling alerts" items={[[true, "On"], [false, "Off"]]} value={struggling} onChange={setStruggling} />
        <SimRow label="Played" items={[[6, "Thru 6"], [9, "Thru 9"], [13, "Thru 13"], [18, "All 18"]]} value={thru} onChange={setThru} />
        <SimButton label="One more hole" onPress={() => setThru((n) => Math.min(18, n + 1))} />
      </>
    )}>
      <ScrollView contentContainerStyle={styles.list}>
        <Text style={styles.note}>Nothing is sent. Big plays use the trip Highlights wording; the rest is draft until it's approved.</Text>
        {steps.map((s) => (
          <View key={s.hole} style={styles.hole}>
            <Text style={styles.holeHead}>{`Hole ${s.hole}   ${toParText(s.toPar)}${s.pace === null ? "" : `   pace ${s.pace}`}`}</Text>
            {s.alerts.length === 0 ? <Text style={styles.quiet}>No alert</Text> : s.alerts.map((a) => {
              const values = { ...a.values, Username: "camlatto" };
              // Big plays use the trip Highlights wording (the app's built-in copy here); the rest the catalog's version 1.
              const fromHighlights = a.kind in HIGHLIGHT_RULE;
              const picked = fromHighlights && BUILT_IN_HIGHLIGHTS ? highlightWords(BUILT_IN_HIGHLIGHTS, a.kind, values, () => 0) : null;
              const words = fromHighlights ? picked && { title: picked.title, body: picked.body } : catalogEntry(a.kind as NotificationKind)?.wording?.[0];
              return <View key={a.event} style={styles.alert}>
                <Text style={styles.who}>{a.audience === "everyone" ? "Followers, friends, trip mates" : "Followers"}</Text>
                <Text style={styles.title}>{words ? fillBlanks(words.title, values) : a.kind}</Text>
                {words ? <Text style={styles.body}>{fillBlanks(words.body, values)}</Text> : null}
              </View>;
            })}
          </View>
        ))}
      </ScrollView>
    </SimulatorShell>
  );
}

const styles = StyleSheet.create({
  list: { paddingHorizontal: gutter, paddingTop: 12, paddingBottom: 80, gap: 10 },
  note: { fontFamily: fonts.regular, fontSize: 13, color: withAlpha(colors.cream, 0.7) },
  hole: { gap: 6 },
  holeHead: { fontFamily: fonts.bold, fontSize: 15, color: colors.goldBright },
  quiet: { fontFamily: fonts.regular, fontSize: 13, color: withAlpha(colors.cream, 0.5) },
  alert: { padding: 12, borderRadius: 14, backgroundColor: withAlpha(colors.cream, 0.08), gap: 2 },
  who: { fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 0.5, color: withAlpha(colors.cream, 0.6) },
  title: { fontFamily: fonts.bold, fontSize: 15, color: colors.cream },
  body: { fontFamily: fonts.regular, fontSize: 14, color: colors.cream },
});
