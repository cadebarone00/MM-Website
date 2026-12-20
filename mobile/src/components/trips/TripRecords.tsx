import { useCallback, useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SymbolView } from "expo-symbols";
import { AppModal as Modal } from "~/components/AppModal.tsx";
import { BackButton } from "~/components/BackButton.tsx";
import { FullScreenPage } from "~/components/FullScreenPage.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { StateSlot } from "~/components/StateSlot.tsx";
import { courseDisplayName } from "@/lib/platform/courseDisplayName";
import { SECTIONS, toParText, type RecordRow, type TripRecord } from "@/lib/platform/tripRecords/records";
import { holders, whoName, type ProofCard, type ProofMatch, type RecordsReply, type RecordsView } from "@/lib/platform/tripRecords/view";
import { apiJson } from "~/lib/api.ts";
import { colors, fonts, gutter, minTap } from "~/lib/theme.ts";

/**
 * Trip Archive → Records (project_specs.md "Trip Records in the Trip Archive", owner 2026-12-20): every record of a trip
 * series, all time or one year; a record opens its top 10 and the scorecards that prove it; a name opens that player.
 * Everything shown is worked out by the server from the cards; nothing is calculated here.
 */
export function TripRecords({ visible, seriesKey, onClose }: { visible: boolean; /** Open on this series; null = the one with the most trips. */ seriesKey: string | null; onClose: () => void }) {
  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose}>
      {visible && <RecordsLoader seriesKey={seriesKey} onClose={onClose} />}
    </Modal>
  );
}

function RecordsLoader({ seriesKey, onClose }: { seriesKey: string | null; onClose: () => void }) {
  const [want, setWant] = useState<{ key: string | null; year: number | null }>({ key: seriesKey, year: null });
  const [replies, setReplies] = useState<Record<string, RecordsReply>>({});
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);
  const slot = `${want.key}|${want.year}`, reply = replies[slot];
  useEffect(() => {
    if (replies[slot]) return;
    const stop = new AbortController();
    setFailed(false);
    const query = [want.key && `series=${encodeURIComponent(want.key)}`, want.year && `year=${want.year}`].filter(Boolean).join("&");
    void apiJson<RecordsReply>(`/api/app/golf-trips/records${query ? `?${query}` : ""}`, { signal: stop.signal }).then((r) => {
      if (stop.signal.aborted) return;
      if (r.ok) setReplies((old) => ({ ...old, [slot]: r.body })); else setFailed(true);
    });
    return () => stop.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one load per choice (or Try again)
  }, [slot, tries]);
  const series = reply?.series ?? Object.values(replies)[0]?.series ?? [];
  return <RecordsPage key={want.key ?? ""} reply={reply ?? null} series={series} seriesKey={want.key ?? Object.values(replies)[0]?.key ?? null} year={want.year} failed={failed}
    onRetry={() => setTries((n) => n + 1)} onYear={(year) => setWant((w) => ({ ...w, year }))} onSeries={(key) => setWant({ key, year: null })} onClose={onClose} />;
}

type Page = { record: string } | { player: string };

export function RecordsPage({ reply, series, seriesKey, year, failed, onRetry, onYear, onSeries, onClose }: {
  reply: RecordsReply | null; series: RecordsReply["series"]; seriesKey: string | null; year: number | null; failed: boolean;
  onRetry: () => void; onYear: (year: number | null) => void; onSeries: (key: string) => void; onClose: () => void;
}) {
  const [pages, setPages] = useState<Page[]>([]);
  const [open, setOpen] = useState<string[]>([SECTIONS[0]]);
  const view = reply?.view ?? null, page = pages[pages.length - 1];
  const go = useCallback((next: Page) => setPages((p) => [...p, next]), []);
  const back = () => pages.length ? setPages((p) => p.slice(0, -1)) : onClose();
  const current = series.find((s) => s.key === seriesKey);
  const record = page && "record" in page ? view?.records.find((r) => r.id === page.record) : undefined;
  const title = !page ? current?.name ?? "Records" : "record" in page ? record?.name ?? "Record" : view ? whoName(view, page.player) : "";
  const toggle = (name: string) => setOpen((o) => o.includes(name) ? o.filter((x) => x !== name) : [...o, name]);

  return (
    <FullScreenPage style={styles.page}>
      <View style={styles.top}>
        <BackButton onPress={back} />
        <View pointerEvents="none" style={styles.titleBox}>
          <Text accessibilityRole="header" style={styles.title} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.75}>{title}</Text>
          {(!page || year !== null) && <Text style={styles.subtitle}>{page ? year : "Records"}</Text>}
        </View>
      </View>

      {/* Kept mounted under a record, so Back lands where you left the list. */}
      <View style={[styles.fill, page && styles.hidden]}>
        {series.length > 1 && <Tabs items={series.map((s) => ({ id: s.key, label: s.name }))} on={seriesKey ?? ""} onPick={onSeries} />}
        {!!current && current.years.length > 1 && <Tabs items={[{ id: "", label: "All Time" }, ...current.years.map((y) => ({ id: String(y), label: String(y) }))]} on={year === null ? "" : String(year)} onPick={(id) => onYear(id ? Number(id) : null)} />}
        {!view ? (
          <StateSlot height={240} tone="dark" state={reply ? { kind: "empty", message: "No records yet" } : failed ? { kind: "error", message: "Couldn't load records", onRetry } : { kind: "loading" }} />
        ) : (
          <ScrollView contentContainerStyle={styles.list}>
            {SECTIONS.map((name) => {
              const records = view.records.filter((r) => r.section === name);
              if (!records.length) return null;
              const shown = open.includes(name);
              return (
                <View key={name} style={styles.section}>
                  <Pressable accessibilityRole="button" accessibilityState={{ expanded: shown }} onPress={() => toggle(name)} style={({ pressed }) => [styles.sectionHead, pressed && styles.pressed]}>
                    <Text style={styles.sectionName}>{name}</Text>
                    <Text style={styles.sectionCount}>{records.length}</Text>
                    <SymbolView name={shown ? "chevron.up" : "chevron.down"} size={13} tintColor="rgba(251,248,241,0.6)" />
                  </Pressable>
                  {shown && records.map((r) => <RecordLine key={r.id} view={view} record={r} allTime={year === null} onPress={() => go({ record: r.id })} />)}
                </View>
              );
            })}
          </ScrollView>
        )}
      </View>

      {view && record && <RecordDetail key={`${pages.length}${record.id}`} view={view} record={record} allTime={year === null} onPlayer={(who) => go({ player: who })} />}
      {view && page && "player" in page && <PlayerDetail key={`${pages.length}${page.player}`} view={view} who={page.player} allTime={year === null} onRecord={(id) => go({ record: id })} />}
    </FullScreenPage>
  );
}

function Tabs({ items, on, onPick }: { items: { id: string; label: string }[]; on: string; onPick: (id: string) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabs} contentContainerStyle={styles.tabsRow}>
      {items.map((t) => (
        <Pressable key={t.id} accessibilityRole="tab" accessibilityState={{ selected: t.id === on }} onPress={() => onPick(t.id)} style={[styles.tab, t.id === on && styles.tabOn]}>
          <Text style={[styles.tabText, t.id === on && styles.tabTextOn]}>{t.label}</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

const tripOf = (view: RecordsView, id?: string) => view.trips.find((t) => t.id === id);
const spot = (holes?: number[]) => !holes?.length ? null : holes.length === 1 ? `Hole ${holes[0]}` : null;
/** Who a row belongs to: a player, a pair, two rivals, or (for a hole, course or day) the place itself. */
function rowName(view: RecordsView, record: TripRecord, row: RecordRow): string {
  if (row.who.length) return row.who.map((w) => whoName(view, w)).join(record.id.startsWith("rival.") ? " vs. " : " & ");
  return [row.course && courseDisplayName(row.course), spot(row.holes) ?? (row.holes?.length ? `Holes ${row.holes[0]} to ${row.holes[row.holes.length - 1]}` : null)].filter(Boolean).join(", ");
}
function rowPlace(view: RecordsView, row: RecordRow, allTime: boolean): string {
  const trip = tripOf(view, row.trip);
  return [allTime && trip ? String(trip.year) : null, row.round ? `Round ${row.round}` : null, row.who.length && row.course ? courseDisplayName(row.course) : null, row.who.length ? spot(row.holes) : null].filter(Boolean).join(", ");
}

/** One record on the list: its name, who holds it, the number and the year. */
function RecordLine({ view, record, allTime, onPress }: { view: RecordsView; record: TripRecord; allTime: boolean; onPress: () => void }) {
  const held = holders(record), first = held[0];
  const names = [...new Set(held.map((r) => rowName(view, record, r)))];
  const who = !first || record.each ? null : record.feat && record.total > 1 ? `First: ${names[0]}` : record.tied > record.rows.length ? `${record.tied} Times` : names.length > 2 ? `${names.length} Tied` : names.join(", ");
  const value = !first ? "Unclaimed" : record.each ? `${record.total}` : record.feat && record.total > 1 ? `${record.total} Times` : first.text;
  const isNew = held.some((r) => tripOf(view, r.trip)?.live), when = held.length === 1 && allTime ? tripOf(view, first!.trip)?.year : undefined;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={[record.name, value, who, when].filter(Boolean).join(", ")} disabled={!first} onPress={onPress} style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <View style={styles.rowText}>
        <Text style={styles.rowName}>{record.name}</Text>
        {who && <Text style={styles.rowMeta} numberOfLines={1}>{who}</Text>}
      </View>
      <View style={styles.rowRight}>
        <Text style={first ? styles.rowValue : styles.unclaimed}>{value}</Text>
        {isNew ? <Text style={styles.isNew}>NEW</Text> : when ? <Text style={styles.rowMeta}>{when}</Text> : null}
      </View>
    </Pressable>
  );
}

/** The top 10 (ties share a place). Tap one for its proof; the first is open. */
function RecordDetail({ view, record, allTime, onPlayer }: { view: RecordsView; record: TripRecord; allTime: boolean; onPlayer: (who: string) => void }) {
  const [open, setOpen] = useState<number | null>(0);
  const level = (a: RecordRow, b: RecordRow) => Math.abs(a.value - b.value) < 1e-9 && Math.abs((a.sub ?? 0) - (b.sub ?? 0)) < 1e-9;
  return (
    <ScrollView contentContainerStyle={styles.list}>
      {record.rows.map((row, i) => {
        const place = record.each || record.feat ? null : record.rows.findIndex((r) => level(r, row)) + 1;
        const where = rowPlace(view, row, allTime), shown = open === i;
        return (
          <View key={i} style={styles.section}>
            <Pressable accessibilityRole="button" accessibilityState={{ expanded: shown }} onPress={() => setOpen(shown ? null : i)} style={({ pressed }) => [styles.detailRow, pressed && styles.pressed]}>
              {place !== null && <Text style={[styles.place, place === 1 && styles.placeFirst]}>{place}</Text>}
              <View style={styles.rowText}>
                <Text style={styles.rowName}>{rowName(view, record, row)}</Text>
                {!!where && <Text style={styles.rowMeta}>{where}</Text>}
              </View>
              <View style={styles.rowRight}>
                <Text style={styles.rowValue}>{row.text}</Text>
                {tripOf(view, row.trip)?.live && <Text style={styles.isNew}>NEW</Text>}
              </View>
            </Pressable>
            {shown && <Proof view={view} row={row} onPlayer={onPlayer} />}
          </View>
        );
      })}
      {(record.feat || record.tied > record.rows.length) && record.total > record.rows.length && <Text style={styles.more}>{(record.feat ? record.total : record.tied) - record.rows.length} More</Text>}
    </ScrollView>
  );
}

function Proof({ view, row, onPlayer }: { view: RecordsView; row: RecordRow; onPlayer: (who: string) => void }) {
  const cards = (row.cards ?? []).flatMap((id) => view.cards[id] ? [view.cards[id]] : []);
  const matches = [...(row.match ? [row.match] : []), ...(row.matches ?? [])].flatMap((id) => view.matches[id] ? [view.matches[id]] : []);
  const people = row.who.filter((w) => !w.startsWith("team:"));
  return (
    <View style={styles.proof}>
      {row.parts?.map((p) => <Line key={p.trip} left={String(tripOf(view, p.trip)?.year ?? "")} right={p.text} />)}
      {cards.length <= 2 ? cards.map((c, i) => <ScoreGrid key={i} view={view} card={c} lit={row.holes} named={cards.length > 1 || row.who.length !== 1} />)
        : cards.map((c, i) => <Line key={i} left={cardName(view, c, row.who.length !== 1)} right={cardScore(c, row.holes)} />)}
      {matches.map((m, i) => <MatchLine key={i} view={view} match={m} />)}
      {people.map((who) => (
        <Pressable key={who} accessibilityRole="button" accessibilityLabel={`${whoName(view, who)} page`} onPress={() => onPlayer(who)} style={({ pressed }) => [styles.person, pressed && styles.pressed]}>
          <Text style={styles.personName}>{whoName(view, who)}</Text>
          <SymbolView name="chevron.right" size={13} tintColor={colors.goldBright} />
        </Pressable>
      ))}
    </View>
  );
}

const cardName = (view: RecordsView, c: ProofCard, withWho: boolean) => `${withWho ? `${whoName(view, c.who)}, ` : ""}${tripOf(view, c.trip)?.year ?? ""} Round ${c.round}`;
const total = (c: ProofCard, at: 1 | 2 | 3) => c.holes.every((h) => h[at] !== null) ? c.holes.reduce((a, h) => a + h[at]!, 0) : null;
/** One hole counted: the score on it. Else the round's score. */
function cardScore(c: ProofCard, lit?: number[]): string {
  if (lit?.length === 1) return String(c.holes.find((h) => h[0] === lit[0])?.[2] ?? "–");
  const strokes = total(c, 2), par = total(c, 1);
  return strokes === null ? "–" : par === null ? String(strokes) : `${strokes} (${toParText(strokes - par)})`;
}

function Line({ left, right }: { left: string; right: string }) {
  return <View style={styles.line}><Text style={styles.lineLeft}>{left}</Text><Text style={styles.lineRight}>{right}</Text></View>;
}

/** The scorecard, nine holes a row; the holes that set the record are lit gold. */
function ScoreGrid({ view, card, lit, named }: { view: RecordsView; card: ProofCard; lit?: number[]; named: boolean }) {
  const holes = [...card.holes].sort((a, b) => a[0] - b[0]), putts = holes.some((h) => h[3] !== null);
  const nines = [holes.filter((h) => h[0] <= 9), holes.filter((h) => h[0] > 9)].filter((n) => n.length);
  return (
    <View style={styles.grid}>
      <Line left={named ? cardName(view, card, true) : "Total"} right={cardScore(card)} />
      {nines.map((nine, i) => (
        <View key={i}>
          {([["Hole", 0], ["Par", 1], ["Score", 2], ...(putts ? [["Putts", 3]] : [])] as [string, 0 | 1 | 2 | 3][]).map(([label, at]) => (
            <View key={label} style={styles.gridRow}>
              <Text style={styles.gridLabel}>{label}</Text>
              {nine.map((h) => {
                const on = at === 2 && !!lit?.includes(h[0]);
                return <View key={h[0]} style={[styles.cell, on && styles.cellLit]}><Text style={[at === 2 ? styles.score : styles.small, on && styles.scoreLit]}>{h[at] ?? "–"}</Text></View>;
              })}
              <View style={styles.cell}><Text style={at === 2 ? styles.score : styles.small}>{at === 0 ? (nine[0][0] <= 9 ? "Out" : "In") : nine.every((h) => h[at] !== null) ? nine.reduce((a, h) => a + h[at]!, 0) : "–"}</Text></View>
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

function MatchLine({ view, match }: { view: RecordsView; match: ProofMatch }) {
  const side = (i: 0 | 1) => match.sides[i].map((w) => whoName(view, w)).join("\n") || "No player";
  return (
    <View style={styles.match}>
      <Text style={styles.matchWhere}>{tripOf(view, match.trip)?.year} Round {match.round}, {match.format}</Text>
      <View style={styles.matchRow}>
        <Text style={[styles.matchSide, match.winner === 0 && styles.matchWon]}>{side(0)}</Text>
        <Text style={styles.matchResult}>{match.result}</Text>
        <Text style={[styles.matchSide, styles.matchRight, match.winner === 1 && styles.matchWon]}>{side(1)}</Text>
      </View>
    </View>
  );
}

/** A player: their numbers, then every record they hold. */
function PlayerDetail({ view, who, allTime, onRecord }: { view: RecordsView; who: string; allTime: boolean; onRecord: (id: string) => void }) {
  const numbers = view.records.filter((r) => (r.section === "Career" && r.id !== "career.improved") || r.id === "match.pct")
    .flatMap((r) => { const row = r.rows.find((x) => x.who.includes(who)); return row ? [{ id: r.id, label: r.name.replace(/^(Most|Best) /, ""), text: row.text }] : []; });
  const held = view.records.filter((r) => holders(r).some((x) => x.who.includes(who)));
  return (
    <ScrollView contentContainerStyle={styles.list}>
      <View style={styles.section}>
        <View style={styles.sectionHead}><Text style={styles.sectionName}>{allTime ? "Career" : "Trip"}</Text></View>
        <View style={styles.proof}>{numbers.map((n) => <Line key={n.id} left={n.label} right={n.text} />)}</View>
      </View>
      {held.length > 0 && <View style={styles.section}>
        <View style={styles.sectionHead}><Text style={styles.sectionName}>Records Held</Text><Text style={styles.sectionCount}>{held.length}</Text></View>
        {held.map((r) => <RecordLine key={r.id} view={view} record={r} allTime={allTime} onPress={() => onRecord(r.id)} />)}
      </View>}
    </ScrollView>
  );
}

const faint = "rgba(251,248,241,0.12)", muted = "rgba(251,248,241,0.7)";
const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.darkBackground },
  fill: { flex: 1 },
  hidden: { display: "none" },
  top: { flexDirection: "row", alignItems: "center", minHeight: 52, paddingHorizontal: gutter },
  titleBox: { position: "absolute", left: 64, right: 64, alignItems: "center" },
  title: { fontFamily: fonts.bold, fontSize: 20, textAlign: "center", color: colors.cream },
  subtitle: { fontFamily: fonts.regular, fontSize: 13, color: muted, marginTop: 1 },
  tabs: { flexGrow: 0, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: "rgba(251,248,241,0.2)" },
  tabsRow: { paddingHorizontal: gutter, gap: 22 },
  tab: { minHeight: minTap, justifyContent: "center", borderBottomWidth: 2, borderBottomColor: "transparent" },
  tabOn: { borderBottomColor: colors.goldBright },
  tabText: { fontFamily: fonts.semibold, fontSize: 16, color: muted },
  tabTextOn: { color: colors.goldBright },
  list: { paddingHorizontal: gutter, paddingTop: 14, paddingBottom: 48, gap: 10 },
  pressed: { opacity: 0.7 },
  section: { borderRadius: 16, borderWidth: 1, borderColor: "rgba(201,168,110,0.4)", backgroundColor: "rgba(255,255,255,0.04)", overflow: "hidden" },
  sectionHead: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 52, paddingHorizontal: 16 },
  sectionName: { flex: 1, fontFamily: fonts.bold, fontSize: 19, color: colors.cream },
  sectionCount: { fontFamily: fonts.semibold, fontSize: 15, color: muted },
  row: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 58, paddingVertical: 9, paddingHorizontal: 16, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: faint },
  detailRow: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 60, paddingVertical: 10, paddingHorizontal: 16 },
  rowText: { flex: 1, minWidth: 0, gap: 1 },
  rowName: { fontFamily: fonts.semibold, fontSize: 16, color: colors.cream },
  rowMeta: { fontFamily: fonts.regular, fontSize: 14, color: muted },
  rowRight: { alignItems: "flex-end", maxWidth: "45%" },
  rowValue: { fontFamily: fonts.bold, fontSize: 19, textAlign: "right", fontVariant: ["tabular-nums"], color: colors.goldBright },
  unclaimed: { fontFamily: fonts.semibold, fontSize: 15, color: colors.gold },
  isNew: { fontFamily: fonts.capsBold, fontSize: 11, letterSpacing: 1, color: colors.goldBright },
  more: { textAlign: "center", fontFamily: fonts.regular, fontSize: 15, color: muted },
  place: { width: 24, fontFamily: fonts.bold, fontSize: 18, color: muted },
  placeFirst: { color: colors.goldBright },
  proof: { paddingHorizontal: 16, paddingBottom: 12, gap: 10 },
  line: { flexDirection: "row", justifyContent: "space-between", gap: 12 },
  lineLeft: { flexShrink: 1, fontFamily: fonts.regular, fontSize: 15, color: colors.cream },
  lineRight: { fontFamily: fonts.semibold, fontSize: 15, fontVariant: ["tabular-nums"], color: colors.cream },
  grid: { gap: 8 },
  gridRow: { flexDirection: "row", alignItems: "center", minHeight: 24 },
  gridLabel: { width: 42, fontFamily: fonts.regular, fontSize: 12, color: muted },
  cell: { flex: 1, minHeight: 24, alignItems: "center", justifyContent: "center", borderRadius: 5 },
  cellLit: { backgroundColor: colors.goldBright },
  small: { fontFamily: fonts.regular, fontSize: 12, fontVariant: ["tabular-nums"], color: muted },
  score: { fontFamily: fonts.bold, fontSize: 15, fontVariant: ["tabular-nums"], color: colors.cream },
  scoreLit: { color: colors.maroon900 },
  match: { gap: 3 },
  matchWhere: { textAlign: "center", fontFamily: fonts.regular, fontSize: 13, color: muted },
  matchRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  matchSide: { flex: 1, fontFamily: fonts.regular, fontSize: 15, color: muted },
  matchRight: { textAlign: "right" },
  matchWon: { fontFamily: fonts.semibold, color: colors.cream },
  matchResult: { fontFamily: fonts.bold, fontSize: 16, color: colors.goldBright },
  person: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: minTap, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: faint },
  personName: { fontFamily: fonts.semibold, fontSize: 16, color: colors.goldBright },
});
