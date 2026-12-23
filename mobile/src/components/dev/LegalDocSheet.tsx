import { useMemo } from "react";
import { StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SlideUp } from "~/components/SlideUp.tsx";
import { PRIVACY_TEXT, TERMS_TEXT } from "~/lib/legalDocs.ts";
import { parseLegal, type Inline } from "~/lib/legalMarkdown.ts";
import { colors, fonts, gutter, radius } from "~/lib/theme.ts";

export type LegalDoc = "terms" | "privacy";

/**
 * Dev only (Account Creation simulator): the Terms & Conditions or Privacy Policy DRAFT in the standard 85% slide-up,
 * read from docs/legal via lib/legalDocs.ts. Blanks still to fill in ([LEGAL ENTITY NAME]…) are highlighted in gold.
 */
export function LegalDocSheet({ doc, onClose }: { doc: LegalDoc; onClose: () => void }) {
  const blocks = useMemo(() => parseLegal(doc === "terms" ? TERMS_TEXT : PRIVACY_TEXT), [doc]);
  return (
    <SlideUp onClose={onClose}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.draft}><Text style={styles.draftText}>DRAFT · not published yet</Text></View>
        {blocks.map((block, i) => {
          switch (block.kind) {
            case "heading": return <Text key={i} accessibilityRole="header" style={block.level === 1 ? styles.h1 : block.level === 2 ? styles.h2 : styles.h3}><Words parts={block.text} /></Text>;
            case "paragraph": return <Text key={i} style={styles.body}><Words parts={block.text} /></Text>;
            case "item": return (
              <View key={i} style={styles.item}>
                <Text style={styles.marker}>{block.marker}</Text>
                <Text style={[styles.body, styles.itemText]}><Words parts={block.text} /></Text>
              </View>
            );
            case "quote": return <View key={i} style={styles.quote}><Text style={styles.body}><Words parts={block.text} /></Text></View>;
            case "rule": return <View key={i} style={styles.rule} />;
            case "table": return (
              <View key={i} style={styles.table}>
                {block.rows.map((row, r) => (
                  <View key={r} style={[styles.tableRow, r > 0 && styles.tableLine]}>
                    {row.map((cell, c) => (
                      <Text key={c} style={c === 0 ? styles.cellFirst : styles.cell}>
                        {c > 0 && <Text style={styles.cellLabel}>{block.header[c]?.map((p) => p.text).join("")}: </Text>}
                        <Words parts={cell} />
                      </Text>
                    ))}
                  </View>
                ))}
              </View>
            );
          }
        })}
      </ScrollView>
    </SlideUp>
  );
}

function Words({ parts }: { parts: Inline[] }) {
  return <>{parts.map((part, i) => <Text key={i} style={[part.bold && styles.bold, part.placeholder && styles.placeholder]}>{part.text}</Text>)}</>;
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: gutter, paddingBottom: 96, gap: 10 },
  draft: { alignSelf: "flex-start", paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.goldBright },
  draftText: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 1, color: colors.goldBright },
  h1: { marginTop: 4, fontFamily: fonts.bold, fontSize: 26, color: colors.cream },
  h2: { marginTop: 14, fontFamily: fonts.bold, fontSize: 20, color: colors.cream },
  h3: { marginTop: 8, fontFamily: fonts.semibold, fontSize: 17, color: colors.cream },
  body: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22, color: colors.wizardMuted },
  bold: { fontFamily: fonts.bold, color: colors.cream },
  placeholder: { color: colors.page, backgroundColor: colors.goldBright },
  item: { flexDirection: "row", gap: 8, paddingLeft: 4 },
  marker: { minWidth: 18, fontFamily: fonts.semibold, fontSize: 15, lineHeight: 22, color: colors.goldBright },
  itemText: { flex: 1 },
  quote: { paddingLeft: 12, borderLeftWidth: 3, borderLeftColor: colors.goldBright },
  rule: { height: StyleSheet.hairlineWidth, marginVertical: 6, backgroundColor: colors.wizardLine },
  table: { borderRadius: radius.control, borderWidth: 1, borderColor: colors.wizardLine, backgroundColor: colors.wizardFill },
  tableRow: { padding: 12, gap: 4 },
  tableLine: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.wizardLine },
  cellFirst: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 21, color: colors.cream },
  cell: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.wizardMuted },
  cellLabel: { fontFamily: fonts.semibold, color: colors.cream },
});
